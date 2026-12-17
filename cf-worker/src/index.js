
export default {
  async fetch(request) {
    const response = await fetch(request);
    const newResponse = new Response(response.body, response);
    const url = new URL(request.url);
    const pathname = url.pathname.toLocaleLowerCase();
    switch (pathname) {
      case '/':
        newResponse.headers.set("Access-Control-Allow-Origin", "https://gfilter.app");
        newResponse.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
        newResponse.headers.set("X-Content-Type-Options", "nosniff");
        newResponse.headers.set("Permissions-Policy", "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), fullscreen=(), display-capture=(), midi=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), sync-xhr=(), xr-spatial-tracking=(), autoplay=(), clipboard-read=(), clipboard-write=(), gamepad=()");
        newResponse.headers.set("Content-Security-Policy", "default-src 'self' https://apis.google.com https://accounts.google.com https://content.googleapis.com https://gmail.googleapis.com https://content-gmail.googleapis.com https://accounts.google.com/gsi/client 'sha256-fswFAdvwUyb4lNYteM5jMJUjGy4pKKs4WoS92FvayNo=' 'sha256-OBTN3RiyCV4Bq7dFqZ5a2pAXjnCcCYeTJMO2I/LYKeo=' 'sha256-OQDK+p/HS+BOVX067ZtcVgksGuGkqx6t1KuxCEb38qU=' 'sha256-Iqv4w5zoIqbiAvlGHKyv9nNRtRQtAaCiWxHHAvHxBTc=' 'sha256-UR082MYQGYo26HgsExcteNvzDWImxjQa2/Fvyih0Omw=' 'sha256-j4V3/gKNRgYKxOD6a0Psj6kkugeSyJM/fVpw0RKvfxw=' 'sha256-k/PgT6EdZL/eyXfPdgSyBog0RRa8x3ikVF14cB5NJUc=';");
        break;
      case '/help':
        newResponse.headers.set("Access-Control-Allow-Origin", "https://gfilter.app");
        newResponse.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
        newResponse.headers.set("X-Content-Type-Options", "nosniff");
        newResponse.headers.set("Permissions-Policy", "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), fullscreen=(), display-capture=(), midi=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), sync-xhr=(), xr-spatial-tracking=(), autoplay=(), clipboard-read=(), clipboard-write=(), gamepad=()");
        newResponse.headers.set("Content-Security-Policy", "default-src 'self' https://accounts.google.com/gsi/client 'sha256-fswFAdvwUyb4lNYteM5jMJUjGy4pKKs4WoS92FvayNo=' 'sha256-OBTN3RiyCV4Bq7dFqZ5a2pAXjnCcCYeTJMO2I/LYKeo=' 'sha256-k3+rQqoMYHEPWEDL2ERvtoK+6/DesiJixlp/NWCBxn4=' 'sha256-xJaV0alFksATY45blxygx7ivo16T21eWaunAM/PJ3Zc=' 'sha256-y4Rt0BZSRyVdWBTVLyAg11mJ4kP8huCOKFyj3KTu9y8=' 'sha256-WD61Duzm5yZ80g4s7Wy29ryaYEhDLJoDAFF7TEC4yBg=' 'sha256-0M28C2m1anJPq/WByel0wPXoqYPlPL+Rw3Nhbm2TDyc=' 'sha256-+sAaPhzSloy3Bqg3U3uxs2xZ7laefpJMlJlGrljSLn0=' 'sha256-+mj5tuBIr3KO225NzjLPf6lS+cEcZtZ/T48lpn53/8E=' 'sha256-C/93mvstYCtMtsGbGxylxrAueuoA5NfpChMSAF7MKbc=' 'sha256-SjFYHMsFopgDLhHbgvtuD7PHr1AKcfvNKwEFjZiB3ks=';");
        break;
      case '/privacy':
        newResponse.headers.set("Access-Control-Allow-Origin", "https://gfilter.app");
        newResponse.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
        newResponse.headers.set("X-Content-Type-Options", "nosniff");
        newResponse.headers.set("Permissions-Policy", "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), fullscreen=(), display-capture=(), midi=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), sync-xhr=(), xr-spatial-tracking=(), autoplay=(), clipboard-read=(), clipboard-write=(), gamepad=()");
        newResponse.headers.set("Content-Security-Policy", "default-src 'self' https://accounts.google.com/gsi/client 'sha256-fswFAdvwUyb4lNYteM5jMJUjGy4pKKs4WoS92FvayNo=' 'sha256-OBTN3RiyCV4Bq7dFqZ5a2pAXjnCcCYeTJMO2I/LYKeo=' 'sha256-k3+rQqoMYHEPWEDL2ERvtoK+6/DesiJixlp/NWCBxn4=' 'sha256-5fcm3O7wUcqBoQcVCNQhR/aKjvj+krBk4OeLyQuzcTA=' 'sha256-mAAEhd6U889xhSM5DkJMaZS8sHxlJqBw2z3/s0CDRaw=' 'sha256-T27TLe3F9KcuoE3mzTSUrCY7prePQ8n8iaFaBfafKgg=' 'sha256-0M28C2m1anJPq/WByel0wPXoqYPlPL+Rw3Nhbm2TDyc=' 'sha256-AMtIagB3jqKb31RK7vwL7VKHB+yOlY1SxT0+5+Mtl1E=' 'sha256-at4MqsBaGlIOLBQuMm7hdoDjIRQTyS03mvOY268MeH4=' 'sha256-ViwtDtIbJ03x0zcLgtzWg9f95T5TRiR2hTWHnd0y2YM=' 'sha256-OUFvsEezlGtXvJ77oMXlypEyfK6UKKx03sIdCCSVctY=' 'sha256-E06P0zeHCa0Lz0idcl8AgK0QCemXBFCyFai/TKUFxlI=' 'sha256-WkSWU9oRR0MadSRC/k3sKgFmsdUAHMvcL/Ruu1K3vjo=' 'sha256-XSiFgrmODFkcb20Ex+RTC2PvoSQecdE1A7w9iWg7uZY=' 'sha256-uiptplizy1RZcZgBYgIF55Z+ko9Uz6OIQ3gn7IEwQUI=';");
        break;
      default:
        newResponse.headers.set("Access-Control-Allow-Origin", "https://gfilter.app");
        newResponse.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
        newResponse.headers.set("X-Content-Type-Options", "nosniff");
        newResponse.headers.set("Permissions-Policy", "accelerometer=(), camera=(), geolocation=(), gyroscope=(), magnetometer=(), microphone=(), payment=(), usb=(), fullscreen=(), display-capture=(), midi=(), picture-in-picture=(), publickey-credentials-get=(), screen-wake-lock=(), sync-xhr=(), xr-spatial-tracking=(), autoplay=(), clipboard-read=(), clipboard-write=(), gamepad=()");
        newResponse.headers.set("Content-Security-Policy", "default-src 'self' https://accounts.google.com/gsi/client 'sha256-fswFAdvwUyb4lNYteM5jMJUjGy4pKKs4WoS92FvayNo=' 'sha256-B3Jk7Rws8l6DgOhoy0oMP4k8gk16joGygBpDXz05ZXo=' 'sha256-Z5XTK23DFuEMs0PwnyZDO9SWxemQ5HxcpVaBNuUJyWY=' 'sha256-62bzXi2UhdWpYgtGCqraCZs6PtBsZ0N+iYsYwCmJyFM=' 'sha256-jKE6QZqne5OsrfemNvuLSNoud++NsCOiSlGuIsQns5o=' 'sha256-tdnkoSkLUgRhOgw6H8vgY/Cqyq1n8ju33p/Pple8Dyg=' 'sha256-OBTN3RiyCV4Bq7dFqZ5a2pAXjnCcCYeTJMO2I/LYKeo=' 'sha256-3oFadNd61kezQhozmyBANIbPXERxieHl7V4pxM76nr4=' 'sha256-iGUOI6A/Y6yWlB1f7nHYs39A0nnlU0cTizrNpJF/dqE=' 'sha256-PuOR+LZBqrKb4ePpBB6hBCpSuljEq9ohELpHi6j0q8g=' 'sha256-0UKs159IAjUZkkq73/WHW2wzaYF3ra9Tej2nhyV9myE=' 'sha256-i/k9dNlim2bw/P4uBE6H5TkwSixGtVIyDp1QCZNZnrE=';");
        break;
    }
    return newResponse;
  }
}
