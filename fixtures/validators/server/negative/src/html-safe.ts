export function render(el, raw) {
  el.innerHTML = "";
  el.innerHTML = '<b>ok</b>';
  el.innerHTML = DOMPurify.sanitize(raw);
  const safe = DOMPurify.sanitize(raw);
  el.innerHTML = safe;
  return <div dangerouslySetInnerHTML={{ __html: "<p>static</p>" }} />;
}
