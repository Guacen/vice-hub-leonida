"""SRVGGNetCompact (Real-ESRGAN, BSD-3-Clause) como ONNX mínimo (codificador protobuf
propio, sin dependencias extra) + inferencia con onnxruntime. Solo para tools/build_tiles.py."""
import struct
import numpy as np
import onnxruntime as ort
import pthload

def _varint(n):
    out = bytearray()
    n &= (1 << 64) - 1
    while True:
        b = n & 0x7F; n >>= 7
        if n: out.append(b | 0x80)
        else: out.append(b); return bytes(out)

def _key(field, wt): return _varint((field << 3) | wt)
def f_int(field, v): return _key(field, 0) + _varint(int(v))
def f_bytes(field, b):
    if isinstance(b, str): b = b.encode()
    return _key(field, 2) + _varint(len(b)) + b
def f_float(field, v): return _key(field, 5) + struct.pack('<f', v)

def tensor(name, arr):
    arr = np.ascontiguousarray(arr, dtype=np.float32)
    return b''.join(f_int(1, d) for d in arr.shape) + f_int(2, 1) + f_bytes(8, name) + f_bytes(9, arr.tobytes())

def attr_ints(name, vals): return f_bytes(1, name) + b''.join(f_int(8, v) for v in vals) + f_int(20, 7)
def attr_int(name, v): return f_bytes(1, name) + f_int(3, v) + f_int(20, 2)
def attr_str(name, s): return f_bytes(1, name) + f_bytes(4, s) + f_int(20, 3)

def node(op, ins, outs, name, attrs=()):
    return b''.join(f_bytes(1, i) for i in ins) + b''.join(f_bytes(2, o) for o in outs) + f_bytes(3, name) + f_bytes(4, op) + b''.join(f_bytes(5, a) for a in attrs)

def value_info(name, dims):
    shape = b''.join(f_bytes(1, f_int(1, d) if isinstance(d, int) else f_bytes(2, d)) for d in dims)
    ttype = f_int(1, 1) + f_bytes(2, shape)
    return f_bytes(1, name) + f_bytes(2, f_bytes(1, ttype))

def build(pth):
    p = pthload.load(pth)['params']
    idx = sorted({int(k.split('.')[1]) for k in p})
    nodes, inits, cur = [], [], 'x'
    for i in idx:
        w = p[f'body.{i}.weight']
        if w.ndim == 4:
            inits += [tensor(f'w{i}', w), tensor(f'b{i}', p[f'body.{i}.bias'])]
            out = f'c{i}'
            nodes.append(node('Conv', [cur, f'w{i}', f'b{i}'], [out], f'conv{i}',
                              [attr_ints('kernel_shape', [3, 3]), attr_ints('pads', [1, 1, 1, 1])]))
        else:
            inits.append(tensor(f's{i}', w.reshape(-1, 1, 1)))
            out = f'a{i}'
            nodes.append(node('PRelu', [cur, f's{i}'], [out], f'prelu{i}'))
        cur = out
    nodes.append(node('DepthToSpace', [cur], ['y'], 'shuffle', [attr_int('blocksize', 4), attr_str('mode', 'CRD')]))
    graph = (b''.join(f_bytes(1, n) for n in nodes) + f_bytes(2, 'srvgg') + b''.join(f_bytes(5, t) for t in inits)
             + f_bytes(11, value_info('x', [1, 3, 'H', 'W'])) + f_bytes(12, value_info('y', [1, 3, 'H4', 'W4'])))
    model = f_int(1, 8) + f_bytes(2, 'vicehub') + f_bytes(7, graph) + f_bytes(8, f_bytes(1, '') + f_int(2, 13))
    return model

class Upscaler:
    def __init__(self, pth, threads=4):
        so = ort.SessionOptions(); so.intra_op_num_threads = threads
        self.sess = ort.InferenceSession(build(pth), so, providers=['CPUExecutionProvider'])
    def __call__(self, rgb_u8):
        x = rgb_u8.astype(np.float32).transpose(2, 0, 1)[None] / 255.0
        y = self.sess.run(None, {'x': x})[0]
        base = np.repeat(np.repeat(x, 4, axis=2), 4, axis=3)
        out = np.clip((y + base)[0].transpose(1, 2, 0), 0, 1)
        return (out * 255.0 + 0.5).astype(np.uint8)
