"""Original score, 120 bpm. Stereo field, percussion, transitions and the closing motif."""
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io.wavfile import write

rate = 48000
duration = 37.5
mix = np.zeros((2, round(rate*duration)))
room = np.zeros_like(mix)
rand = np.random.default_rng(71)
tau = np.pi * 2


def frequency(note):
    return 440 * 2 ** ((note-69)/12)


def clock(seconds):
    return np.arange(round(rate * seconds)) / rate


def place(at, signal, gain, pan=0, send=.18):
    i = round(at*rate)
    size = min(len(signal), mix.shape[1]-i)
    stereo = signal[:size] * gain * np.sqrt([[1-pan], [1+pan]])
    mix[:, i:i+size] += stereo
    room[:, i:i+size] += stereo*send


def noise(t, lo, hi):
    filt = butter(2, [lo, hi], fs=rate, btype='bandpass', output='sos')
    n = sosfilt(filt, rand.standard_normal(len(t)))
    return n/np.std(n)


def bell(at, note, gain, pan=0, decay=.31):
    t = clock(5*decay)
    x = tau * frequency(note) * t
    voice = (np.sin(x+.92*np.sin(2.006*x)*np.exp(-t*16)) + .33*np.sin(1.002*x)
             + .21*np.sin(3.01*x)*np.exp(-t*9)+.13*np.sin(5.015*x)*np.exp(-t*18))
    place(at, voice * np.exp(-t/decay) * (1-np.exp(-680*t)), gain, pan, .63)


def chord(at, notes, length, gain):
    t = clock(length+1.15)
    env = (1-np.exp(-4*t))*np.exp(-np.maximum(0,t-length)*3.4)
    pulse = 1-.20*np.exp(-np.mod(t,.5)*8)
    for note in notes:
        x = tau * frequency(note)*t
        for i in (-1, 1):
            phase = x*(1+.0026*i)+.24*np.sin(t*4.1)+rand.uniform(0,tau)
            bright = .48+.35*np.sin(t*2.7+note*.2)
            pad = np.sin(phase)+bright*(.42*np.sin(phase*2)+.22*np.sin(phase*3)+.13*np.sin(phase*4))
            place(at, pad*env*pulse, gain, i*.67, .39)


def low(at, note, length, gain):
    t = clock(length)
    phase = frequency(note)*tau*t
    env = (1-np.exp(-t*36)) * np.minimum(1,(length-t)*13) * (.98-.54*np.exp(-np.mod(t,.5)*12))
    place(at, np.tanh(1.12*np.sin(phase)+.31*np.sin(phase*2)+.14*np.sin(phase*3))*env, gain, send=.025)


def impact(at, gain):
    t = clock(.7)
    body = np.sin(tau*(49*t+2.8*(1-np.exp(-t*53))))*np.exp(-t*10)
    tick = noise(t, 1300, 6800)*np.exp(-t*193)
    place(at, np.tanh(1.6*body+.16*tick), gain, send=.06)


def sweep(at, width, gain, side):
    t = clock(2*width)
    u = t/width-1
    for pan in (-1, 1):
        wave = noise(t, 140, 1100)*.73 + noise(t, 2400, 10500)*.14
        place(at-width, wave*np.exp(-7*(u-pan*side*.18)**2), gain, pan*.85, .43)


# D major / B minor. Chords change with the edits.
chords = [
    (0, 38, [50,57,64,66], .019),
    (1.5, 35, [50,57,61,66], .033),
    (5.5, 31, [50,54,57,59], .036),
    (9.5, 33, [49,52,59,64], .032),
    (12.5, 38, [50,57,61,66], .033),
    (16.5, 35, [47,54,57,62], .025),
    (20.5, 31, [47,54,57,62], .040),
    (25, 38, [45,54,57,64], .041),
    (28, 33, [45,52,57,61], .036),
    (30, 31, [47,50,57,66], .037),
    (32, 33, [49,52,59,64], .034),
    (33.5, 38, [50,57,64,66,73], .03),
]
for index, (at, bass, voices, level) in enumerate(chords):
    length = (chords[index+1][0] if index+1<len(chords) else 36.4)-at
    chord(at, voices, length, level)
    low(at, bass, length, .13 if index in (0,11) else .216)
    if at==0 or at>=33.5:
        continue
    for i in range(round(length*4)):
        accent = i%8
        if at==16.5 and i%2==0:
            continue
        n = voices[[0,2,1,3,1,2,3,2][accent]] + 12
        if accent==6 and at>=20:
            n += 12
        bell(at+.25*i, n, [.067,.038,.042,.053][i%4], .48*np.sin(i*1.92), .145)

for at in [1.5, 5.5, 7, 11, 12.5, 16.5, 20.5, 25, 30, 33.5]:
    sweep(at, .73 if at not in (11,12.5,25) else 1.2, .039, (-1)**int(at))
    impact(at, .51)
    t = clock(1.2)
    place(at, np.sin(tau*(37*t+.57*(1-np.exp(-23*t))))*np.exp(-t*4), .18, send=.22)

for i in range(64):
    at = 1.5+i*.5
    if 16.5<=at<20.5 or 10.5<=at<12.5:
        continue
    if i%4==0 or (i%4==3 and at>5.5):
        if at not in (1.5,5.5,7,12.5,20.5,25,30):
            impact(at,.30)
    if 5.5<=at<32:
        t = clock(.24)
        place(at+.25, noise(t,6800,14000)*np.exp(-t*46), .033, .4*(-1)**i)
        if i%4==2:
            clap = noise(t,900,5600)*np.exp(-t*23)+.75*np.sin(t*1150)*np.exp(-t*33)
            place(at,clap,.082,send=.51)

# Actuators on the drive bays and the lock.
for at in (5.65, 7.48, 8.07, 21.48, 21.87, 22.04):
    t = clock(.18)
    click = noise(t,2200,6500)*np.exp(-t*121)+np.sin(t*1820)*np.exp(-t*47)
    place(at,click,.103,rand.uniform(-.64,.64),.57)
for at,n in [(0,81),(.5,78),(.75,76),(1.5,74),(12.5,78),(13,81),(14,85),
             (17,78),(18,73),(19,74),(25,78),(26,81),(26.75,85),(27,86),
             (28.5,83),(30,78),(31,74),(32.5,76),(33.5,81),(33.94,78),(34.22,76),(34.6,74)]:
    bell(at,n,.091 if at<33 else .136,.25*np.cos(at*3),.59)

for ch in range(2):
    # Short plate reverb and a dotted eighth delay, with crossfeed.
    t = clock(2.85)
    impulse = noise(t, 240, 6700)*np.exp(-2.68*t)*np.minimum(t*31,1)
    impulse[:1250] = 0
    impulse *= .85/np.linalg.norm(impulse)
    mix[ch] += fftconvolve(room[ch],impulse)[:mix.shape[1]]
    for j in (1,2,3):
        delay = round(rate*.375*j)
        mix[ch,delay:] += room[(ch+j)%2,:-delay]*(.45**j)
fade = np.clip((duration-clock(duration))/1.22,0,1)**2
mix = .89*np.tanh(mix*1.34)*fade
write('out/film/score.wav',rate,np.int16(mix.T*32767))
