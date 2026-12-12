# Chimney breast calculator

Open index.html directly in a browser. The three-panel shell has a vertical back wall, mirrored sides, level ends and equal stock thickness measured normal to each face. The default thickness is 3/4 in.

Drag the model to orbit, scroll to zoom, or focus the canvas and use arrow keys and +/-.

## Geometry

For vertical height H, side taper S and front taper F, each side moves inward by A = H tan(S) and the front moves inward by B = H tan(F). Front face rise is hypot(H,B). Side face rise is hypot(H,A). Each face's cut off square is atan(offset / face rise), with offsets A and B respectively. The rear side edge stays square on the panel face.

The front and side outward unit normals have dot product sin(S) sin(F). The blade tilt from vertical is half the angle between these normals. Thickness sets the inner outline: at each level the sides shift horizontally by thickness / cos(S) and the front by thickness / cos(F).

## Test and publish

Run `node --test geometry.test.cjs` from this directory. Copy this directory's contents into the new repository root. In Settings > Pages select Deploy from a branch, the branch containing these files, and /(root). All asset paths are relative. No build or dependencies are required.
