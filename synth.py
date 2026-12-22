"""Render mono CMU SLT speech using the local Flite 2.x / libmp3lame C libraries."""
from ctypes import (CDLL, POINTER, Structure, byref, c_int, c_void_p, c_char_p,
                    c_short, create_string_buffer, RTLD_GLOBAL)
from ctypes.util import find_library

class Wave(Structure):
    _fields_ = [('type', c_char_p), ('rate', c_int), ('length', c_int),
                ('channels', c_int), ('pcm', POINTER(c_short))]

def bind(lib, name, output, *inputs):
    fn = getattr(lib, name)
    fn.restype, fn.argtypes = output, inputs
    return fn

def load(name):
    return CDLL(find_library(name), mode=RTLD_GLOBAL)

flite = load('flite')
load('flite_usenglish')
load('flite_cmulex')
slt = load('flite_cmu_us_slt')
flite.flite_init()
voice = bind(slt, 'register_cmu_us_slt', c_void_p, c_char_p)(None)
speak = bind(flite, 'flite_text_to_wave', POINTER(Wave), c_char_p, c_void_p)
release = bind(flite, 'delete_wave', None, POINTER(Wave))
lame = load('mp3lame')
init = bind(lame, 'lame_init', c_void_p)
configure = [bind(lame, 'lame_set_' + name, c_int, c_void_p, c_int)
             for name in ('in_samplerate','out_samplerate','num_channels','brate','quality')]
ready = bind(lame, 'lame_init_params', c_int, c_void_p)
encode = bind(lame, 'lame_encode_buffer', c_int, c_void_p, c_void_p, c_void_p, c_int, c_void_p, c_int)
flush = bind(lame, 'lame_encode_flush', c_int, c_void_p, c_void_p, c_int)
close = bind(lame, 'lame_close', c_int, c_void_p)

def render(phrase):
    sample = speak(phrase.encode('ascii'), voice)
    encoder = init()
    try:
        w = sample.contents
        if w.channels != 1 or w.rate != 16000 or not 1000 < w.length < 60*w.rate:
            raise ValueError((phrase, w.channels,w.rate,w.length))
        for setter, value in zip(configure, (w.rate,16000,1,32,4)):
            if setter(encoder, value) < 0:
                raise ValueError('Invalid MP3 configuration')
        if ready(encoder) < 0:
            raise ValueError('Cannot initialize MP3 encoding')
        buf = create_string_buffer(w.length * 2 + 16384)
        n = encode(encoder, w.pcm, w.pcm, w.length, buf, len(buf))
        if n < 0:
            raise ValueError(phrase)
        tail = flush(encoder, byref(buf, n), len(buf)-n)
        if tail < 0:
            raise ValueError(phrase)
        return buf.raw[:n+tail]
    finally:
        release(sample)
        close(encoder)
