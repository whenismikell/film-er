/** Gesture containment: while a drag is in flight, the body carries a class that pins the grabbing cursor
 *  and switches off text selection and pointer events everywhere, so moving over text, buttons or
 *  links under the card changes nothing until the gesture ends. */
export const grab = {
  start: () => document.body.classList.add('gesture-grabbing'),
  end: () => document.body.classList.remove('gesture-grabbing'),
}
