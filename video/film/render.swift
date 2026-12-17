// Offline compute renderer. All motion and focus are evaluated from the shot clock.
import Foundation
import Metal
import MetalPerformanceShaders

let args = CommandLine.arguments
let width = Int(args[1])!, height = Int(args[2])!, samples = Int(args[3])!
let dir = "out/film/"
let device = MTLCreateSystemDefaultDevice()!
let queue = device.makeCommandQueue()!
let source = try ["studio", "objects", "signal", "finish"].map {
    try String(contentsOfFile: "film/\($0).metal", encoding: .utf8)
}.joined(separator: "\n")
let library = try device.makeLibrary(source: source, options: nil)
func pipeline(_ name: String) throws -> MTLComputePipelineState {
    try device.makeComputePipelineState(function: library.makeFunction(name: name)!)
}
let draw = try pipeline("draw"), finish = try pipeline("finish")
func texture(_ fmt: MTLPixelFormat, _ w: Int, _ h: Int) -> MTLTexture {
    let desc = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: fmt, width: w, height: h, mipmapped: false)
    desc.usage = [.shaderRead, .shaderWrite]
    desc.storageMode = .shared
    return device.makeTexture(descriptor: desc)!
}
let region = MTLRegionMake2D(0, 0, width, height)
let raw = texture(.rgba16Float, width, height)
let soft = texture(.rgba16Float, width, height)
let haze = texture(.rgba16Float, width, height)
let frame = texture(.rgba8Unorm, width, height)
let portrait = width < height
let shortSide = Float(min(width,height))
let lens = MPSImageGaussianBlur(device: device, sigma: shortSide * 0.004)
let bloom = MPSImageGaussianBlur(device: device, sigma: shortSide * 0.016)
lens.edgeMode = .clamp
bloom.edgeMode = .clamp
let titles = texture(.rgba8Unorm, portrait ? 1080 : 1920, portrait ? 1920 : 1080)
let artwork = texture(.rg16Float, 2048, 2048)
let head = texture(.r16Float, 1536, 1536)
func load(_ tex: MTLTexture, _ file: String) throws {
    let stride = tex.pixelFormat == .r16Float ? 2 : 4
    let data = try Data(contentsOf: URL(fileURLWithPath: dir + file))
    precondition(data.count == tex.width * tex.height * stride)
    data.withUnsafeBytes { bytes in
        tex.replace(region: MTLRegionMake2D(0, 0, tex.width, tex.height), mipmapLevel: 0,
                    withBytes: bytes.baseAddress!, bytesPerRow: tex.width * stride)
    }
}
try load(head, "head.bin")
try load(artwork, "art.bin")
let cuts: [Float] = [0, 1.5, 5.5, 7, 11, 12.5, 16.5, 20.5, 25, 30, 33.5, 37.5]
let fps = 30
let frames = args.count > 4 ? args.dropFirst(4).map { Int((Float($0)! * Float(fps)).rounded()) } : Array(0..<Int(cuts.last! * Float(fps)))
var prior = -1
var data = Data(count: width * height * 4)
let start = Date()
for (index, number) in frames.enumerated() {
    try autoreleasepool {
        let time = Float(number) / Float(fps)
        let scene = cuts.lastIndex(where: { time >= $0 })!
        if scene != prior {
            try load(titles, "\(portrait ? "v" : "h")\(scene).bin")
            prior = scene
        }
        var clock = SIMD4<Float>(Float(scene), time - cuts[scene], cuts[scene+1] - cuts[scene], Float(samples))
        let cmd = queue.makeCommandBuffer()!
        func dispatch(_ state: MTLComputePipelineState, _ images: [MTLTexture]) {
            let encoder = cmd.makeComputeCommandEncoder()!
            encoder.setComputePipelineState(state)
            encoder.setBytes(&clock, length: 16, index: 0)
            for (i, tex) in images.enumerated() { encoder.setTexture(tex, index: i) }
            encoder.dispatchThreads(MTLSize(width: width, height: height, depth: 1),
                                    threadsPerThreadgroup: MTLSize(width: 16, height: 8, depth: 1))
            encoder.endEncoding()
        }
        dispatch(draw, [raw, artwork, head])
        lens.encode(commandBuffer: cmd, sourceTexture: raw, destinationTexture: soft)
        bloom.encode(commandBuffer: cmd, sourceTexture: soft, destinationTexture: haze)
        dispatch(finish, [frame, raw, soft, haze, titles])
        cmd.commit()
        cmd.waitUntilCompleted()
        if let err = cmd.error { throw err }
        data.withUnsafeMutableBytes { frame.getBytes($0.baseAddress!, bytesPerRow: width*4, from: region, mipmapLevel: 0) }
        FileHandle.standardOutput.write(data)
        if index % 60 == 0 || index + 1 == frames.count {
            let line = String(format: "%d/%d   %.2fs\n", index+1, frames.count, Date().timeIntervalSince(start))
            FileHandle.standardError.write(Data(line.utf8))
        }
    }
}
