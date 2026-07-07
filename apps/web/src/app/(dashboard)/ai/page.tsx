'use client';

import { motion } from 'framer-motion';
import { ChatInterface } from '@/components/ai/chat-interface';

export default function AIPage() {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="flex h-full flex-col"
    >
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-surface-100">AI Assistant</h1>
        <p className="text-sm text-surface-400">
          Ask questions and get help managing your homelab
        </p>
      </div>
      <div className="flex-1">
        <ChatInterface />
      </div>
    </motion.div>
  );
}
