import sys
sys.path.insert(0,'/home/user/aicoding/tools/zeroline/v4')
import grid, titan6
from PIL import Image
c=grid.load(sys.argv[1], titan6.WARM); im=c.img()
bg=Image.new('RGBA',im.size,(74,88,104,255)); bg.alpha_composite(im)
bg.resize((im.width*12,im.height*12),Image.NEAREST).save(sys.argv[2] if len(sys.argv)>2 else '/tmp/z4/big.png')
