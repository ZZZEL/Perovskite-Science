# Journal website favicons

Original website favicons downloaded on 2026-11-25 for offline demo playback. Preserve original artwork and colors. These are website/publisher icons, shared by journals on the same website.

| Local file | Journal website | Asset source |
| --- | --- | --- |
| science.png | https://www.science.org/ | https://www.google.com/s2/favicons?domain=www.science.org&sz=32 |
| mdpi.png | https://www.mdpi.com/journal/molecules | https://www.mdpi.com/favicon/favicon-32x32.png |
| nature.png | https://www.nature.com/nmat/ and https://www.nature.com/nenergy/ | https://www.google.com/s2/favicons?domain=www.nature.com&sz=32 |
| rsc.png | https://pubs.rsc.org/en/journals/journalissues/ee | https://www.google.com/s2/favicons?domain=pubs.rsc.org&sz=32 |

MDPI's journal page declares the downloaded favicon directly. Nature declares `/static/images/favicons/nature/favicon-32x32.png`; its asset request redirected to an identity transit page. Science and RSC returned HTTP 403 to direct requests. Their website favicons and Nature's were retrieved from Google's cached site favicon service and visually checked (Science's red S, Nature's white n, RSC's multicolor emblem). The application uses only these local files and never requests that service at runtime.
