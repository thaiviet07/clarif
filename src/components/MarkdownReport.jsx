import ReactMarkdown from 'react-markdown'
import remarkGfm from 'remark-gfm'

function MarkdownReport({ markdown }) {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={{
        table: ({ ...props }) => (
          <div className="overflow-x-auto">
            <table {...props} className="w-full border-collapse text-sm" />
          </div>
        ),
        th: ({ ...props }) => (
          <th
            {...props}
            className="border border-[#D8E2F0] bg-[#F4F8FF] px-3 py-2 text-left text-xs font-medium text-[#60708C]"
          />
        ),
        td: ({ ...props }) => (
          <td
            {...props}
            className="border border-[#D8E2F0] px-3 py-2 text-sm text-[#60708C]"
          />
        ),
        a: ({ ...props }) => (
          <a {...props} className="text-[#173F8A] underline underline-offset-4" />
        ),
      }}
    >
      {markdown}
    </ReactMarkdown>
  )
}

export default MarkdownReport
