import { Config } from "@remotion/cli/config";

// WebGL через ANGLE (Metal на macOS) — для three.js
Config.setChromiumOpenGlRenderer("angle");
Config.setVideoImageFormat("png");
Config.setCodec("h264");
Config.setPixelFormat("yuv420p");
Config.setCrf(14);
Config.setX264Preset("slow");
Config.setConcurrency(4);
Config.setOverwriteOutput(true);
