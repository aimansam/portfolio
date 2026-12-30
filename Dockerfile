FROM node:22-slim AS node

# The portfolio (Astro) and the build scripts need Node; the blog (Jekyll) needs Ruby.
FROM ruby:3.4 AS build
COPY --from=node /usr/local/bin/node /usr/local/bin/node
COPY --from=node /usr/local/lib/node_modules /usr/local/lib/node_modules
RUN ln -s ../lib/node_modules/npm/bin/npm-cli.js /usr/local/bin/npm

WORKDIR /workspace

COPY ./package.json ./package-lock.json ./
COPY ./portfolio-site/package.json ./portfolio-site/
RUN npm ci

# The blog's gems, in their own layer so content edits do not download them again.
COPY ./scripts/lib/jekyll.js ./scripts/lib/sites.js ./scripts/lib/
COPY ./content/site/sites.json ./content/site/sites.json
COPY ./blog-site/Gemfile ./blog-site/Gemfile.lock ./blog-site/
RUN node scripts/lib/jekyll.js

COPY ./scripts ./scripts
COPY ./content ./content
COPY ./assets ./assets
COPY ./portfolio-site ./portfolio-site
COPY ./blog-site ./blog-site
COPY ./card ./card

# Builds all three sites: dist/portfolio, dist/blog and dist/card.
ENV FETCH_BADGES=1
RUN npm run build && npm run check

# Blog (pwn.aimansam.my):  docker build --target blog .
FROM nginx:alpine AS blog
COPY ./nginx-static.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/dist/blog /usr/share/nginx/html
EXPOSE 80

# Link hub (aimansam.my):  docker build --target card .
FROM nginx:alpine AS card
COPY ./nginx-static.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/dist/card /usr/share/nginx/html
EXPOSE 80

# Portfolio (portfolio.aimansam.my): the default target.
FROM nginx:alpine AS portfolio
COPY ./nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /workspace/dist/portfolio /usr/share/nginx/html
EXPOSE 80
