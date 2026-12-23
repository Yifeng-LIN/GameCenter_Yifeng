# Assemble et chiffre le campus : python tools/campus/chiffre.py <man.json> <data.bin> game/campus/data/campus.enc  (mot de passe : variable PRIVE_PW)
import hashlib, json, os, struct, sys, zlib
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
man, brut, sortie = sys.argv[1:4]
m = json.dumps(json.load(open(man)), separators=(',', ':')).encode(); m += b' ' * (-(4 + len(m)) % 4)
z = zlib.compress(struct.pack('<I', len(m)) + m + open(brut, 'rb').read(), 9)
sel, iv = os.urandom(16), os.urandom(12); k = hashlib.pbkdf2_hmac('sha256', os.environ['PRIVE_PW'].encode(), sel, 150000, 32)
open(sortie, 'wb').write(b'PRV1' + sel + iv + AESGCM(k).encrypt(iv, z, None)); print(len(z) / 1e6, 'Mo')
