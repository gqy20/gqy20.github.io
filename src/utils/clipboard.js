export async function copyText(text) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch { /* Some browsers permit a user-initiated legacy copy instead. */ }
  const field = document.createElement('textarea')
  const focused = document.activeElement
  field.value = text
  field.style.cssText = 'position:fixed;left:-9999px;top:0'
  // Content outside a modal dialog is inert and cannot receive the selection.
  const container = focused?.closest('dialog[open]') || document.body
  container.append(field)
  try {
    field.select()
    return document.execCommand?.('copy') === true
  } catch {
    return false
  } finally {
    field.remove()
    focused?.focus({ preventScroll: true })
  }
}
