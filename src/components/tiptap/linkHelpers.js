export function selectionHasLink(editor) {
  if (!editor) return false
  if (editor.isActive('link')) return true
  const { state } = editor
  const linkMark = state.schema.marks.link
  if (!linkMark) return false
  const { from, to, empty } = state.selection
  if (empty) return false
  return state.doc.rangeHasMark(from, to, linkMark)
}

export function getSelectionLinkHref(editor) {
  if (!editor) return ''
  const direct = editor.getAttributes('link')?.href
  if (direct) return direct
  const { state } = editor
  const linkMark = state.schema.marks.link
  if (!linkMark) return ''
  const { from, to } = state.selection
  let found = ''
  state.doc.nodesBetween(from, to, (node) => {
    if (found) return false
    const m = node.marks?.find((mk) => mk.type === linkMark)
    if (m?.attrs?.href) {
      found = m.attrs.href
      return false
    }
    return true
  })
  return found
}

export function removeEditorLink(editor) {
  if (!editor) return
  const { empty } = editor.state.selection
  if (empty) {
    editor.chain().focus().extendMarkRange('link').unsetLink().run()
  } else {
    editor.chain().focus().unsetLink().run()
  }
}

export function applyEditorLink(editor, rawUrl) {
  if (!editor) return
  const url = String(rawUrl || '').trim()
  if (!url) {
    removeEditorLink(editor)
    return
  }
  const { empty } = editor.state.selection
  if (empty) {
    editor.chain().focus().extendMarkRange('link').setLink({ href: url, target: '_blank' }).run()
  } else {
    editor.chain().focus().setLink({ href: url, target: '_blank' }).run()
  }
}
