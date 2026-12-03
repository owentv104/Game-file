export function parseGameIframe(iframeHtml) {
  if (!iframeHtml || typeof iframeHtml !== 'string') {
    return null;
  }

  const parser = new DOMParser();
  const doc = parser.parseFromString(iframeHtml, 'text/html');
  const iframe = doc.querySelector('iframe');
  if (!iframe) {
    return null;
  }

  const rawSrc = (iframe.getAttribute('src') || '').trim();
  if (!rawSrc) {
    return null;
  }

  const isLocalPath =
    (rawSrc.startsWith('/') || rawSrc.startsWith('./')) && !rawSrc.startsWith('//');
  const isHttp = /^https?:\/\//i.test(rawSrc);

  if (!isLocalPath && !isHttp) {
    return null;
  }

  return {
    src: rawSrc,
    title: (iframe.getAttribute('title') || 'Arcade Game').trim(),
    isExternal: isHttp,
  };
}
