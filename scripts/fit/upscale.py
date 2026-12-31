"""Enlarges small photos with Real-ESRGAN (realesr-general-x4v3). Without torch installed, fit.py uses plain resizing."""
import functools
import os
import urllib.request
from pathlib import Path

RELEASE = "https://github.com/xinntao/Real-ESRGAN/releases/download/v0.2.5.0/"
FILES = ("realesr-general-x4v3.pth", "realesr-general-wdn-x4v3.pth")
CACHE = Path(os.environ.get("FIT_MODELS", Path.home() / ".cache" / "fit-models"))
DENOISE = 0.2  # share of the smoothing model: low keeps the weave of the fabric


@functools.cache
def network():
    import torch
    from torch import nn
    from torch.nn import functional as F

    class Net(nn.Module):
        def __init__(self, features=64, layers=32):
            super().__init__()
            body = [nn.Conv2d(3, features, 3, 1, 1), nn.PReLU(features)]
            for _ in range(layers):
                body += [nn.Conv2d(features, features, 3, 1, 1), nn.PReLU(features)]
            self.body = nn.ModuleList(body + [nn.Conv2d(features, 48, 3, 1, 1)])

        def forward(self, x):
            out = x
            for layer in self.body:
                out = layer(out)
            return F.pixel_shuffle(out, 4) + F.interpolate(x, scale_factor=4, mode="nearest")

    CACHE.mkdir(parents=True, exist_ok=True)
    weights = []
    for name in FILES:
        path = CACHE / name
        if not path.exists():
            part = path.with_suffix(f".{os.getpid()}")
            urllib.request.urlretrieve(RELEASE + name, part)
            part.replace(path)
        weights.append(torch.load(path, map_location="cpu", weights_only=True)["params"])
    net = Net()
    net.load_state_dict({k: DENOISE * weights[0][k] + (1 - DENOISE) * weights[1][k] for k in weights[0]})
    return net.eval()


def available():
    try:
        import torch  # noqa: F401
        return True
    except ImportError:
        return False


def x4(im, tile=256, pad=12):
    """Four times larger, worked in overlapping tiles to keep memory low."""
    import numpy as np
    import torch
    from PIL import Image
    x = torch.from_numpy(np.asarray(im.convert("RGB")).copy()).permute(2, 0, 1)[None].float() / 255
    h, w = x.shape[2:]
    out, net = torch.zeros(1, 3, h * 4, w * 4), network()
    with torch.inference_mode():
        for y in range(0, h, tile):
            for c in range(0, w, tile):
                y0, x0, y2, x2 = max(0, y - pad), max(0, c - pad), min(h, y + tile), min(w, c + tile)
                part = net(x[:, :, y0:min(h, y2 + pad), x0:min(w, x2 + pad)])
                out[:, :, y * 4:y2 * 4, c * 4:x2 * 4] = part[:, :, (y - y0) * 4:(y2 - y0) * 4, (c - x0) * 4:(x2 - x0) * 4]
    return Image.fromarray((out[0].clamp(0, 1).permute(1, 2, 0).numpy() * 255).round().astype("uint8"))


def restore(big, small, alpha, strength=0.7):
    """Puts back fabric texture and colour the network smoothed away: shrunk to the photo's size, `big` should match it."""
    import numpy as np
    from PIL import Image
    from scipy import ndimage as nd
    miss = np.asarray(small).astype(np.float32) - np.asarray(big.resize(small.size, Image.LANCZOS)).astype(np.float32)
    drift = np.stack([nd.gaussian_filter(miss[..., c], 6) for c in range(3)], -1)
    inside = nd.gaussian_filter((np.asarray(alpha) > 250).astype(np.float32), 1)[..., None]
    detail = (miss - drift).mean(2, keepdims=True)  # light and dark only, so no colour noise returns
    miss = (np.clip(drift, -25, 25) + strength * np.clip(detail, -40, 40)) * np.clip(inside * 2 - 1, 0, 1)
    miss = np.stack([np.asarray(Image.fromarray(miss[..., c]).resize(big.size, Image.BICUBIC)) for c in range(3)], -1)
    return Image.fromarray(np.clip(np.asarray(big).astype(np.float32) + miss, 0, 255).astype("uint8"))
