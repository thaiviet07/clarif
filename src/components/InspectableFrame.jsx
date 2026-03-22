function InspectableFrame({
  as: componentTag = 'div',
  active = false,
  context = null,
  onInspect,
  className = '',
  children,
  title,
}) {
  const FrameTag = componentTag
  const interactive = Boolean(active && context && onInspect)

  function handleInspect(event) {
    if (!interactive) {
      return
    }

    event.stopPropagation()
    onInspect(context, {
      clientX: event.clientX,
      clientY: event.clientY,
      bounds: event.currentTarget.getBoundingClientRect(),
    })
  }

  function handleKeyDown(event) {
    if (!interactive) {
      return
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onInspect(context, {
        bounds: event.currentTarget.getBoundingClientRect(),
      })
    }
  }

  return (
    <FrameTag
      onClick={interactive ? handleInspect : undefined}
      onKeyDown={interactive ? handleKeyDown : undefined}
      tabIndex={interactive ? 0 : undefined}
      role={interactive ? 'button' : undefined}
      title={interactive ? title ?? 'Explain with magic wand' : title}
      className={`${className} ${
        interactive
          ? 'relative cursor-crosshair ring-1 ring-[#173F8A]/18 transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:-translate-y-[1px] hover:ring-[#173F8A]/46 hover:shadow-[0px_14px_34px_rgba(17,34,68,0.1)] focus:outline-none focus:ring-[#173F8A]/48'
          : ''
      }`}
    >
      {children}
    </FrameTag>
  )
}

export default InspectableFrame
