/**
 * The typewriter shared by the hero role and the About role.
 *
 * Faithful port of `setupTypingEffect` from public/script.js: the text grows one
 * character at a time, holds for `pause`, then shrinks and moves on to the next
 * role in a loop.
 *
 * Unlike the original it returns a cancel function, so a React effect can stop
 * the loop when it tears down — a dev double-mount would otherwise leave two
 * timers writing the same element.
 */
export function setupTypingEffect(
  elementSelector: string,
  roleList: string[],
  forwardSpeed = 120,
  backwardSpeed = 80,
  pause = 1500,
  startDelay = 0
): () => void {
  const found = document.querySelector(elementSelector);
  if (!found || !roleList.length) return () => {};
  const element: Element = found;

  let index = 0;
  let charIndex = 0;
  let typingForward = true;
  let timeoutId: ReturnType<typeof setTimeout> | null = null;
  let cancelled = false;

  function type() {
    if (cancelled) return;
    const current = roleList[index];
    if (typingForward) {
      charIndex++;
      if (charIndex > current.length) {
        typingForward = false;
        timeoutId = setTimeout(type, pause);
        return;
      }
    } else {
      charIndex--;
      if (charIndex === 0) {
        typingForward = true;
        index = (index + 1) % roleList.length;
      }
    }
    element.textContent = current.substring(0, charIndex);
    timeoutId = setTimeout(type, typingForward ? forwardSpeed : backwardSpeed);
  }

  timeoutId = setTimeout(type, startDelay);

  return () => {
    cancelled = true;
    if (timeoutId !== null) clearTimeout(timeoutId);
  };
}
