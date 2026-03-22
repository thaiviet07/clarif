import {
  Bell,
  Bot,
  MessageSquareText,
  SendHorizontal,
  WandSparkles,
  X,
} from 'lucide-react'

function DockButton({ icon, label, active = false, badge = null, onClick }) {
  const DockIcon = icon

  return (
    <button
      type="button"
      onClick={onClick}
      className={`motion-pill relative inline-flex h-12 w-12 items-center justify-center rounded-full border transition ${
        active
          ? 'border-[#173F8A] bg-[#173F8A] text-white shadow-[0px_12px_26px_rgba(23,63,138,0.28)]'
          : 'border-[#D8E2F0] bg-white text-[#60708C] shadow-[0px_10px_24px_rgba(17,34,68,0.08)] hover:border-[#BFD0E9] hover:text-[#173F8A]'
      }`}
      aria-label={label}
      title={label}
    >
      <DockIcon className="h-5 w-5" />
      {badge ? (
        <span className="absolute -right-1 -top-1 inline-flex min-w-5 items-center justify-center rounded-full bg-[#B42318] px-1.5 py-0.5 text-[10px] font-semibold text-white">
          {badge}
        </span>
      ) : null}
    </button>
  )
}

function NotificationTone({ tone }) {
  if (tone === 'critical') {
    return 'bg-[#FFF1F0] text-[#B42318] border-[#F0C9C6]'
  }

  if (tone === 'warning') {
    return 'bg-[#FFF8E8] text-[#A15C07] border-[#F1DFB8]'
  }

  return 'bg-[#EEF4FF] text-[#173F8A] border-[#C9D8FA]'
}

function MessageBubble({ message }) {
  const isAssistant = message.role === 'assistant'

  return (
    <div className={`motion-slide-up flex ${isAssistant ? 'justify-start' : 'justify-end'}`}>
      <div
        className={`motion-curve-hover max-w-[85%] rounded-[18px] px-4 py-3 text-sm leading-6 shadow-[0px_10px_24px_rgba(17,34,68,0.06)] ${
          isAssistant
            ? 'border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] text-[#183B68]'
            : 'bg-[#173F8A] text-white'
        }`}
      >
        {isAssistant ? (
          <div className="mb-1 flex items-center gap-2 text-[11px] font-semibold text-[#60708C]">
            <Bot className="h-3.5 w-3.5 text-[#173F8A]" />
            Kirk
          </div>
        ) : null}
        <p className="whitespace-pre-wrap">{message.content}</p>
      </div>
    </div>
  )
}

function NotificationCard({ notification }) {
  return (
    <div className="motion-surface motion-curve-hover rounded-[16px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] p-3 shadow-[0px_10px_24px_rgba(17,34,68,0.06)]">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#183B68]">{notification.title}</p>
        <span
          className={`rounded-full border px-2 py-1 text-[10px] font-semibold ${NotificationTone({
            tone: notification.tone,
          })}`}
        >
          {notification.source ?? 'Kirk'}
        </span>
      </div>
      <p className="mt-2 text-xs leading-5 text-[#60708C]">{notification.body}</p>
    </div>
  )
}

function KirkDock({
  panelMode,
  onTogglePanel,
  isMagicWandMode,
  onToggleMagicWand,
  notifications,
  messages,
  inputValue,
  onInputChange,
  onSubmit,
  isLoading,
  quickPrompts,
}) {
  const isChatOpen = panelMode === 'chat'
  const isNotificationsOpen = panelMode === 'notifications'
  const notificationCount = notifications.length

  return (
    <>
      {(isChatOpen || isNotificationsOpen) ? (
        <div className="motion-panel fixed bottom-24 right-5 z-[80] w-[380px] max-w-[calc(100vw-1.5rem)]">
          <div className="overflow-hidden rounded-[24px] border border-[#D8E2F0] bg-[linear-gradient(180deg,#FFFFFF,#F7FAFF)] shadow-[0px_24px_60px_rgba(17,34,68,0.16)]">
            <div className="flex items-center justify-between border-b border-[#E7EDF8] px-4 py-3">
              <div className="flex items-center gap-3">
                <div className="rounded-[14px] bg-[#173F8A] p-2.5 text-white">
                  <Bot className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-semibold text-[#183B68]">Kirk</p>
                  <p className="text-xs text-[#60708C]">
                    {isChatOpen ? 'AI diligence copilot' : 'Workspace notifications'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onTogglePanel(null)}
                className="motion-pill inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D8E2F0] bg-white text-[#60708C] transition hover:text-[#173F8A]"
                aria-label="Close Kirk panel"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isChatOpen ? (
              <>
                <div className="border-b border-[#E7EDF8] px-4 py-3">
                  <div className="flex flex-wrap gap-2">
                    {quickPrompts.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => onSubmit(prompt)}
                        className="motion-pill rounded-full border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-1.5 text-[11px] font-medium text-[#173F8A] transition hover:border-[#BFD0E9]"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                  {isMagicWandMode ? (
                    <div className="motion-slide-up mt-3 rounded-[14px] border border-[#C9D8FA] bg-[#EEF4FF] px-3 py-2 text-xs leading-5 text-[#173F8A]">
                      Magic wand is active. Hover any highlighted metric, panel, or ledger row,
                      then click once to see a short explanation beside your cursor.
                    </div>
                  ) : null}
                </div>

                <div className="max-h-[420px] space-y-3 overflow-y-auto px-4 py-4">
                  {messages.map((message) => (
                    <MessageBubble key={message.id} message={message} />
                  ))}
                  {isLoading ? (
                    <div className="flex justify-start">
                      <div className="motion-slide-up rounded-[18px] border border-[#D8E2F0] bg-white px-4 py-3 text-sm text-[#60708C] shadow-[0px_10px_24px_rgba(17,34,68,0.06)]">
                        Kirk is drafting an answer...
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="border-t border-[#E7EDF8] px-4 py-4">
                  <form
                    onSubmit={(event) => {
                      event.preventDefault()
                      onSubmit(inputValue)
                    }}
                    className="flex items-end gap-2"
                  >
                    <textarea
                      value={inputValue}
                      onChange={(event) => onInputChange(event.target.value)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' && !event.shiftKey) {
                          event.preventDefault()
                          onSubmit(inputValue)
                        }
                      }}
                      rows={3}
                      placeholder="Ask Kirk about the file, risks, or next-step diligence..."
                      className="min-h-[88px] flex-1 resize-none rounded-[16px] border border-[#D8E2F0] bg-white px-3 py-3 text-sm text-[#183B68] outline-none transition duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus:border-[#173F8A] focus:shadow-[0px_0px_0px_4px_rgba(23,63,138,0.08)]"
                    />
                    <button
                      type="submit"
                      disabled={isLoading || !String(inputValue).trim()}
                      className="motion-pill inline-flex h-12 w-12 items-center justify-center rounded-full bg-[#173F8A] text-white shadow-[0px_12px_26px_rgba(23,63,138,0.22)] transition hover:bg-[#12336F] disabled:cursor-not-allowed disabled:bg-[#B7C6E4]"
                    >
                      <SendHorizontal className="h-4 w-4" />
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <div className="max-h-[420px] space-y-3 overflow-y-auto px-4 py-4">
                {notifications.length ? (
                  notifications.map((notification) => (
                    <NotificationCard key={notification.id} notification={notification} />
                  ))
                ) : (
                  <div className="rounded-[16px] border border-dashed border-[#D8E2F0] bg-[#F4F8FF] px-4 py-5 text-sm text-[#60708C]">
                    Kirk has no new notifications right now.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      ) : null}

      {isMagicWandMode && !isChatOpen ? (
        <div className="motion-panel fixed bottom-24 right-5 z-[75] max-w-[320px] rounded-[18px] border border-[#C9D8FA] bg-[#EEF4FF] px-4 py-3 text-sm leading-6 text-[#173F8A] shadow-[0px_16px_34px_rgba(23,63,138,0.14)]">
          Magic wand is on. Click any highlighted card, chart panel, or ledger row to inspect it inline.
        </div>
      ) : null}

      <div className="motion-dock motion-float fixed bottom-5 right-5 z-[85]">
        <div className="flex items-center gap-2 rounded-[26px] border border-[#D8E2F0] bg-white/94 px-3 py-2 shadow-[0px_16px_36px_rgba(17,34,68,0.12)] backdrop-blur-xl">
          <DockButton
            icon={Bell}
            label="Kirk notifications"
            active={isNotificationsOpen}
            badge={notificationCount ? String(notificationCount) : null}
            onClick={() => onTogglePanel(isNotificationsOpen ? null : 'notifications')}
          />
          <DockButton
            icon={MessageSquareText}
            label="Open Kirk chat"
            active={isChatOpen}
            onClick={() => onTogglePanel(isChatOpen ? null : 'chat')}
          />
          <DockButton
            icon={WandSparkles}
            label="Magic wand mode"
            active={isMagicWandMode}
            onClick={onToggleMagicWand}
          />
        </div>
      </div>
    </>
  )
}

export default KirkDock
