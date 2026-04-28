# Genimg

Genimg is a basic GPT-Image-2 image generation page. It supports text-to-image
generation from a prompt and optional image-to-image generation with a reference
image.

The app uses:

- Next.js App Router for the page and API routes.
- APIMart GPT-Image-2 for async image generation.
- Cloudflare R2 for uploaded reference images.
- Cloudflare D1 for anonymous generation task records.

APIMart GPT-Image-2 submits work asynchronously through
`POST /v1/images/generations`, then returns a `task_id` that must be polled
through `GET /v1/tasks/{task_id}`. See the APIMart documentation:
https://docs.apimart.ai/cn/api-reference/images/gpt-image-2/generation

## Getting Started

Install dependencies:

```bash
npm install
```

Create local Cloudflare variables:

```bash
cp .dev.vars.example .dev.vars
```

Then fill in:

- `APIMART_API_KEY`
- `APIMART_IMAGE_MODEL` (defaults to `gpt-image-2-official`)
- `APIMART_SUGGESTION_MODEL` (defaults to `gpt-5.5`)
- `R2_PUBLIC_BASE_URL`

Create Cloudflare resources:

```bash
npx wrangler d1 create genimg
npx wrangler r2 bucket create genimg-images
npx wrangler d1 migrations apply genimg --local
```

Update `wrangler.jsonc` with the D1 `database_id` returned by Cloudflare.

Run the local dev server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Core Flow

1. The user enters a prompt and optionally uploads a reference image.
2. `POST /api/upload` stores the reference image in R2 and returns its public URL.
3. `POST /api/suggest-prompt` can rewrite the current prompt with GPT-5.5.
4. `POST /api/generate` sends the prompt, size, resolution, and optional
   `image_urls` to APIMart.
5. The returned APIMart task id is stored in D1.
6. The page polls `GET /api/tasks/[taskId]` until the task completes or fails.

## Image Parameters

- `size`: `auto`, `1:1`, `3:2`, `2:3`, `4:3`, `3:4`, `5:4`, `4:5`,
  `16:9`, `9:16`, `2:1`, `1:2`, `21:9`, `9:21`.
- `resolution`: `1k`, `2k`, `4k`.
- `4k` only supports `16:9`, `9:16`, `2:1`, `1:2`, `21:9`, and `9:21`.

## Scripts

- `npm run dev`: start Next.js development server.
- `npm run build`: build the Next.js app.
- `npm run preview`: build and preview through OpenNext Cloudflare.
- `npm run deploy`: build and deploy to Cloudflare.
- `npm run lint`: run ESLint.

## Notes

- The app does not include user login in the first version.
- Reference images must be publicly accessible for APIMart to read them.
- Generated image URLs returned by APIMart should be downloaded or copied to
  your own storage if you need long-term retention.
