# China Production Deployment

This project can run behind a mainland China domain, but deployment and content
distribution require accounts and rights held by the site operator.

## Required operator inputs

1. A registered mainland China domain and its ICP filing.
2. A domestic VM, container platform, or serverless container.
3. A Baidu Translate application ID and secret.
4. Domestic OSS/COS/CDN URLs for every media item approved for distribution.

## Configure media

Populate src/data/domestic-media.json before building. Each key is a lesson ID
from src/data/official-catalog.json.

~~~json
{
  "voa-video-01": {
    "file": "https://media.example.cn/english-pulse/video/voa-video-01.mp4",
    "cover": "https://media.example.cn/english-pulse/cover/voa-video-01.jpg"
  },
  "bbc-podcast-01": {
    "file": "https://media.example.cn/english-pulse/audio/bbc-podcast-01.mp3",
    "cover": "https://media.example.cn/english-pulse/cover/bbc-podcast-01.jpg"
  }
}
~~~

Do not add a media URL unless storage, public playback, transcript, and
translation rights have been confirmed.

## Run on a server

~~~sh
cp .env.example .env
# Set BAIDU_TRANSLATE_APP_ID and BAIDU_TRANSLATE_SECRET in .env
npm ci
npm run build
npm start
~~~

The Node service serves the built React app and exposes POST /api/translate.
Place it behind a domestic HTTPS load balancer or Nginx reverse proxy. Bind the
public domain only after ICP filing and HTTPS certificate issuance are complete.

## Docker

~~~sh
docker build -t english-pulse:latest .
docker run --env-file .env -p 8080:8080 english-pulse:latest
~~~
