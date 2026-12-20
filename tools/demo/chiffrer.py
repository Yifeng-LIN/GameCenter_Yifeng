"""Chiffre un fichier pour la version privée (AES-GCM, clé PBKDF2-SHA256 du mot de passe).
Format : 'LYF1' | sel(16) | iv(12) | données chiffrées+tag.  Usage : python chiffrer.py entree sortie motdepasse"""
import os, sys
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
from cryptography.hazmat.primitives.kdf.pbkdf2 import PBKDF2HMAC
from cryptography.hazmat.primitives import hashes
src, dst, pw = sys.argv[1:4]
salt, iv = os.urandom(16), os.urandom(12)
key = PBKDF2HMAC(hashes.SHA256(), 32, salt, 300000).derive(pw.encode())
open(dst, 'wb').write(b'LYF1' + salt + iv + AESGCM(key).encrypt(iv, open(src, 'rb').read(), None))
