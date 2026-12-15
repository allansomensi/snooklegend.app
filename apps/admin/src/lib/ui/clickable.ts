/** Props that make a row or a block clickable, and reachable by keyboard:
 * Tab to it, Enter or Space does what a click does.
 *
 *     <tr {...clickable(() => goto(href))}>
 */
export function clickable(fn: () => void) {
  return {
    tabindex: 0,
    onclick: fn,
    onkeydown: (e: KeyboardEvent) => {
      if (e.target !== e.currentTarget || (e.key !== "Enter" && e.key !== " ")) return;
      e.preventDefault();
      fn();
    },
  };
}
