"""OCR page images with a Qari-OCR model (Qwen2-VL fine-tune), one text file per page.

Usage: python qari.py MODEL_ID PAGES_DIR OUT_DIR [--max-new-tokens N] [--adapter LORA_ID]
With --adapter, MODEL_ID is the base model and the LoRA adapter is applied with peft (Qari v0.2
ships only as an adapter on a 4-bit Unsloth base; on CPU we use the bf16 base instead).
Resumes: pages whose output file exists are skipped. Timings go to OUT_DIR/run.json.
Runs on CPU (bf16) when no GPU is present. Prompt and settings follow the model card.
"""

import argparse
import json
import os
import platform
import resource
import sys
import time
from pathlib import Path

import torch
import transformers
from PIL import Image
from transformers import AutoProcessor, Qwen2VLForConditionalGeneration

PROMPT = (
    "Below is the image of one page of a document, as well as some raw textual content that "
    "was previously extracted for it. Just return the plain text representation of this "
    "document as if you were reading it naturally. Do not hallucinate."
)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("model")
    ap.add_argument("pages", type=Path)
    ap.add_argument("out", type=Path)
    ap.add_argument("--max-new-tokens", type=int, default=2000)
    ap.add_argument("--revision", default=None)
    ap.add_argument("--adapter", default=None)
    args = ap.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    device = "cuda" if torch.cuda.is_available() else "cpu"
    t0 = time.time()
    model = Qwen2VLForConditionalGeneration.from_pretrained(
        args.model, dtype=torch.bfloat16, revision=args.revision
    ).to(device)
    if args.adapter:
        from peft import PeftModel

        model = PeftModel.from_pretrained(model, args.adapter).merge_and_unload()
    model.eval()
    processor = AutoProcessor.from_pretrained(args.adapter or args.model, revision=args.revision)
    load_s = time.time() - t0

    run_path = args.out / "run.json"
    run = json.loads(run_path.read_text()) if run_path.exists() else {"pages": {}}
    run.update(
        model=args.model,
        adapter=args.adapter,
        revision=model.config._commit_hash if hasattr(model.config, "_commit_hash") else None,
        device=device,
        dtype="bfloat16",
        torch=torch.__version__,
        transformers=transformers.__version__,
        python=platform.python_version(),
        threads=torch.get_num_threads(),
        max_new_tokens=args.max_new_tokens,
        prompt=PROMPT,
        load_seconds=round(load_s, 1),
    )

    pages = sorted(args.pages.glob("*.png"))
    for img_path in pages:
        n = int(img_path.stem.split("-")[-1])
        out_txt = args.out / f"page-{n:02d}.txt"
        if out_txt.exists():
            continue
        image = Image.open(img_path).convert("RGB")
        messages = [
            {
                "role": "user",
                "content": [{"type": "image", "image": image}, {"type": "text", "text": PROMPT}],
            }
        ]
        text = processor.apply_chat_template(messages, tokenize=False, add_generation_prompt=True)
        inputs = processor(text=[text], images=[image], padding=True, return_tensors="pt").to(device)
        t = time.time()
        with torch.inference_mode():
            gen = model.generate(**inputs, max_new_tokens=args.max_new_tokens, do_sample=False)
        secs = time.time() - t
        new = gen[:, inputs.input_ids.shape[1] :]
        out = processor.batch_decode(new, skip_special_tokens=True, clean_up_tokenization_spaces=False)[0]
        out_txt.write_text(out + "\n", encoding="utf-8")
        run["pages"][str(n)] = {
            "seconds": round(secs, 1),
            "input_tokens": int(inputs.input_ids.shape[1]),
            "output_tokens": int(new.shape[1]),
            "tokens_per_second": round(new.shape[1] / secs, 2),
            "image_size": list(image.size),
        }
        run["peak_rss_mb"] = round(resource.getrusage(resource.RUSAGE_SELF).ru_maxrss / 1024)
        run_path.write_text(json.dumps(run, indent=2, ensure_ascii=False) + "\n")
        print(f"page {n}: {secs:.0f}s, {new.shape[1]} tokens", flush=True)

    print("done", file=sys.stderr)


if __name__ == "__main__":
    os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
    main()
