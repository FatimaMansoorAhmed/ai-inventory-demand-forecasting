
import { useState } from 'react'
import { Send, Bot, User, Loader2, Sparkles } from 'lucide-react'


function AIChat() {
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      content: "Hi! I'm StockAI Business Analyst. Ask me anything about your products, demand, inventory, or stores."
    }
  ])

  const [question, setQuestion] = useState('')
  const [loading, setLoading] = useState(false)

  const suggestedQuestions = [
    'Which are the top 5 products by demand?',
    'Which products are out of stock?',
    'Which store has the highest demand?',
    'Which products need urgent replenishment?'
  ]

  const sendMessage = async (customQuestion) => {
    const userQuestion = (customQuestion || question).trim()

    if (!userQuestion || loading) return

    setMessages((prev) => [
      ...prev,
      { role: 'user', content: userQuestion }
    ])

    setQuestion('')
    setLoading(true)

    try {
      const response = await fetch('http://127.0.0.1:8000/ai/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          question: userQuestion
        })
      })

      if (!response.ok) {
        throw new Error('Failed to get AI response')
      }

      const data = await response.json()

      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: data.answer }
      ])
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: 'Sorry, something went wrong. Please try again.'
        }
      ])
      console.error(error)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex h-[calc(100vh-150px)] min-h-[500px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white">

      {/* Chat Header */}
      <div className="flex items-center gap-3 border-b border-slate-200 p-5">
        <div className="rounded-xl bg-blue-100 p-3 text-blue-600">
          <Bot size={24} />
        </div>

        <div>
          <h2 className="font-bold text-slate-900">
            StockAI Business Analyst
          </h2>
          <p className="text-sm text-green-600">
            AI Assistant
          </p>
        </div>
      </div>

      {/* Messages */}
      <div className="flex-1 space-y-5 overflow-y-auto p-5">

        {messages.map((message, index) => (
          <div
            key={index}
            className={`flex gap-3 ${
              message.role === 'user'
                ? 'justify-end'
                : 'justify-start'
            }`}
          >
            {message.role === 'assistant' && (
              <div className="h-fit rounded-full bg-blue-100 p-2 text-blue-600">
                <Bot size={18} />
              </div>
            )}

            <div
              className={`max-w-[85%] whitespace-pre-wrap rounded-2xl px-4 py-3 text-sm leading-7 ${
                message.role === 'user'
                  ? 'bg-blue-600 text-white'
                  : 'bg-slate-100 text-slate-800'
              }`}
            >
              {message.content}
            </div>

            {message.role === 'user' && (
              <div className="h-fit rounded-full bg-slate-200 p-2 text-slate-600">
                <User size={18} />
              </div>
            )}
          </div>
        ))}

        {loading && (
          <div className="flex items-center gap-3 text-sm text-slate-500">
            <Loader2 size={20} className="animate-spin" />
            StockAI is analyzing your business data...
          </div>
        )}

      </div>

      {/* Suggested Questions */}
      {messages.length === 1 && (
        <div className="border-t border-slate-100 p-4">
          <p className="mb-3 flex items-center gap-2 text-sm font-semibold text-slate-600">
            <Sparkles size={16} />
            Suggested Questions
          </p>

          <div className="flex flex-wrap gap-2">
            {suggestedQuestions.map((item) => (
              <button
                key={item}
                onClick={() => sendMessage(item)}
                disabled={loading}
                className="rounded-xl border border-slate-200 px-3 py-2 text-left text-xs text-slate-600 transition hover:border-blue-300 hover:bg-blue-50"
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Message Input */}
      <div className="border-t border-slate-200 p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            sendMessage()
          }}
          className="flex gap-3"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask anything about your business..."
            className="min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
          />

          <button
            type="submit"
            disabled={!question.trim() || loading}
            className="rounded-xl bg-blue-600 px-5 py-3 text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Send size={18} />
          </button>
        </form>
      </div>

    </div>
  )
}

export default AIChat
