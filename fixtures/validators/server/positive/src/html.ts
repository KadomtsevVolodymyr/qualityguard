export function render(el, userText) {
  el.innerHTML = userText;
  el.innerHTML = "<b>static</b>";
  const clean = DOMPurify.sanitize(userText);
  el.innerHTML = clean;
}
export const Body = ({ md }) => <div dangerouslySetInnerHTML={{ __html: md }} />;
export const Safe = ({ md }) => <div dangerouslySetInnerHTML={{ __html: DOMPurify.sanitize(md) }} />;
