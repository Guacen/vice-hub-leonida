"""Lector seguro de .pth (zip de PyTorch) sin torch: unpickler restringido que solo
reconstruye tensores (no ejecuta código del archivo). Uso: tools/build_tiles.py."""
import pickle, zipfile, collections
import numpy as np

class _Storage:
    def __init__(self, dtype): self.dtype = dtype

ALLOWED = {
    ('collections', 'OrderedDict'): collections.OrderedDict,
    ('torch', 'FloatStorage'): _Storage(np.float32),
    ('torch', 'HalfStorage'): _Storage(np.float16),
}

def load(path):
    zf = zipfile.ZipFile(path)
    names = zf.namelist()
    prefix = names[0].split('/')[0]
    raw = {}
    def rebuild(storage, offset, size, stride, *rest):
        dtype, key = storage
        buf = raw.get(key)
        if buf is None:
            buf = raw[key] = np.frombuffer(zf.read(f'{prefix}/data/{key}'), dtype=dtype)
        n = int(np.prod(size)) if size else 1
        arr = buf[offset:offset + n] if tuple(stride) == tuple(_contig(size)) else None
        if arr is None:
            arr = np.lib.stride_tricks.as_strided(buf[offset:], shape=size, strides=[s * buf.itemsize for s in stride])
        return np.array(arr, dtype=np.float32).reshape(size)
    class U(pickle.Unpickler):
        def find_class(self, mod, name):
            if (mod, name) == ('torch._utils', '_rebuild_tensor_v2'):
                return rebuild
            if (mod, name) in ALLOWED:
                return ALLOWED[(mod, name)]
            raise pickle.UnpicklingError(f'bloqueado: {mod}.{name}')
        def persistent_load(self, pid):
            # ('storage', storage_type, key, location, numel)
            return (pid[1].dtype, pid[2])
    with zf.open(f'{prefix}/data.pkl') as f:
        return U(f).load()

def _contig(size):
    st, acc = [], 1
    for d in reversed(size):
        st.append(acc); acc *= d
    return list(reversed(st))
