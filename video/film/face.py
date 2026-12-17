"""Construct the relief for the OSIRIS scan, in head-local coordinates."""
from pathlib import Path
import numpy as np

y, x = np.mgrid[1.25:-1.25:1536j, -1.25:1.25:1536j].astype(np.float32)
x = abs(x)


def bump(u, v, w, h):
    return np.exp(-((x-u)/w)**2 - ((y-v)/h)**2)


# Skull, jaw, cheek bones, temples and chin
width = .73 - .17/(1+np.exp((y+.47)*10))
inside = 1-(x/width)**2-((y-.035)/1.055)**2
z = .73*np.sqrt(np.maximum(0, inside))
z += .10*bump(.36, -.19, .25, .18) - .044*bump(.54, .1, .16, .33)
z += .18*bump(0, -.82, .26, .16) + .113*bump(0, -.53, .35, .24)
# Eye sockets, lids and brows
z -= .148*bump(.283, .021, .222, .123)
z += .077*bump(.283, .165-.5*(x-.27)**2, .23, .075)
z += .047*bump(.286, .007, .141, .065)
z -= .039*bump(.286, .006+.38*(x-.286)**2, .142, .012)
z += .018*bump(.281, -.025, .181, .02)
# Bridge, nose tip, nostrils, philtrum
z += .145*bump(0, -.116, .088, .27) + .209*bump(0, -.269, .113, .091)
z += .083*bump(.111, -.301, .061, .061) - .052*bump(.085, -.331, .041, .021)
z -= .031*bump(0, -.405, .031, .059)
# Lips
lip = -.532 + .36*x*x + .012*np.cos(x*30)
z += .073*bump(.056, lip+.034, .145, .043) + .083*bump(0, lip-.041, .171, .044)
z -= .049*bump(0, lip, .228, .012) + .034*bump(.2, -.516, .051, .043)
z -= .036*bump(0, -.656, .14, .034)
z = np.where(inside > 0, z, -.15)
z.astype('float16').tofile(Path('out/film/head.bin'))
