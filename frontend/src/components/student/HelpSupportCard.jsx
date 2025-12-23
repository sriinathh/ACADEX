import React from 'react';

export default function HelpSupportCard(){
  return (
    <div className="bg-slate-900 rounded-xl p-4">
      <h3 className="text-lg font-semibold">Help & Support</h3>
      <div className="mt-3 space-y-2 text-sm">
        <a className="block px-3 py-2 bg-slate-800 rounded" href="mailto:admin@example.com">Contact Admin</a>
        <button className="block w-full text-left px-3 py-2 bg-slate-800 rounded" onClick={() => window.dispatchEvent(new CustomEvent('openChatbot'))}>Ask Doubt (Chatbot)</button>
        <a className="block px-3 py-2 bg-slate-800 rounded" href="/support/ticket">Report Issue</a>
      </div>
    </div>
  );
}
