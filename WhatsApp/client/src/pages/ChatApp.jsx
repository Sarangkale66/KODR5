import { useEffect, useState } from "react";
import { useOutletContext } from "react-router";
import { getChatMessages, sendMessage } from "../api/chat.api.js";
import { io } from "socket.io-client";
import { BACKEND_URL } from "../utils/env.js";

const ChatApp = () => {
    const { selectedChat } = useOutletContext() || {};

    const [messages, setMessages] = useState([]);
    const [loadingMessages, setLoadingMessages] = useState(false);
    const [messageText, setMessageText] = useState("");
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");
    const [socket, setSocket] = useState(null);

    // 1. Connect socket once on mount and clean up on unmount
    useEffect(() => {
        const newSocket = io(BACKEND_URL.split("/api")[0], {
            withCredentials: true,
        });
        setSocket(newSocket);

        const messageReceiver = (incomingMessage) => {
            if (!incomingMessage) return;
            setMessages((prev) => [...prev, incomingMessage]);
        };

        newSocket.on("receive-message", messageReceiver);

        return () => {
            newSocket.off("receive-message", messageReceiver);
            newSocket.disconnect();
        };
    }, []);

    // 2. Join/leave room whenever selectedChat or socket changes
    useEffect(() => {
        if (!socket || !selectedChat?._id) return;

        socket.emit("join-room", selectedChat._id);

        return () => {
            socket.emit("leave-room", selectedChat._id);
        };
    }, [socket, selectedChat?._id]);

    // 3. Fetch chat history when selectedChat changes
    useEffect(() => {
        if (!selectedChat?._id) {
            setMessages([]);
            return;
        }

        let isCancelled = false;

        const fetchMessages = async () => {
            try {
                setLoadingMessages(true);
                setError("");
                const res = await getChatMessages(selectedChat._id);
                if (!isCancelled) {
                    setMessages(res.data?.data || []);
                }
            } catch (err) {
                if (!isCancelled) {
                    setError(err.response?.data?.message || "Failed to load messages");
                }
            } finally {
                if (!isCancelled) {
                    setLoadingMessages(false);
                }
            }
        };

        fetchMessages();

        return () => {
            isCancelled = true;
        };
    }, [selectedChat?._id]);

    const handleSendMessage = async (e) => {
        e.preventDefault();
        const trimmed = messageText.trim();
        if (!trimmed || !selectedChat?._id || sending) return;
        try {
            setSending(true);
            setError("");
            const res = await sendMessage(selectedChat._id, trimmed);
            const newMessage = res.data?.data;
            if (newMessage) {
                setMessages((prev) => [...prev, newMessage]);
                socket?.emit("send-message", {
                    message: newMessage,
                    roomName: selectedChat._id,
                });
            }
            setMessageText("");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to send message");
        } finally {
            setSending(false);
        }
    };

    if (!selectedChat) {
        return (
            <div className="h-full w-full flex flex-col items-center justify-center bg-gradient-to-b from-[#230b03] via-[#1a0802] to-[#160702] text-center px-6">
                <div className="w-14 h-14 mb-4 rounded-full bg-orange-600/20 border border-orange-500/30 flex items-center justify-center">
                    <svg
                        className="w-7 h-7 text-orange-400"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z"
                        />
                    </svg>
                </div>
                <h2 className="text-lg font-semibold text-white">
                    Select a chat to start messaging
                </h2>
                <p className="text-sm text-orange-200/60 mt-1">
                    Pick a direct conversation or group from the sidebar
                </p>
            </div>
        );
    }

    return (
        <div className="h-full w-full flex flex-col bg-gradient-to-b from-[#230b03] via-[#1a0802] to-[#160702] text-white">
            {/* Chat Header */}
            <header className="px-5 py-3.5 flex items-center gap-3 border-b border-orange-500/15 bg-[#1f0a03]/80">
                <div className="w-10 h-10 rounded-full bg-orange-900/50 border border-orange-500/30 flex items-center justify-center text-sm font-semibold text-orange-200">
                    {selectedChat.initials}
                </div>
                <div className="min-w-0">
                    <h2 className="text-sm font-semibold text-white truncate">
                        {selectedChat.name}
                    </h2>
                    <p className="text-xs text-orange-200/55">
                        {selectedChat.type === "group"
                            ? `${selectedChat.membersCount || 0} members`
                            : "Direct chat"}
                    </p>
                </div>
            </header>

            {/* Messages Area */}
            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3">
                {loadingMessages ? (
                    <p className="text-center text-xs text-orange-200/50 py-8">
                        Loading messages...
                    </p>
                ) : messages.length === 0 ? (
                    <p className="text-center text-xs text-orange-200/50 py-8">
                        No messages yet. Say hello!
                    </p>
                ) : (
                    messages.map((msg) => (
                        <div
                            key={msg._id}
                            className="max-w-md px-3.5 py-2.5 rounded-2xl bg-black/30 border border-orange-500/15"
                        >
                            {selectedChat.type === "group" && msg.senderId?.name && (
                                <p className="text-[11px] font-medium text-orange-400 mb-0.5">
                                    {msg.senderId.name}
                                </p>
                            )}
                            <p className="text-sm text-white break-words">{msg.text}</p>
                        </div>
                    ))
                )}
            </div>

            {/* Error Banner */}
            {error && (
                <div className="px-5 py-1.5 text-xs text-orange-300 bg-orange-950/60 border-t border-orange-500/20">
                    {error}
                </div>
            )}

            {/* Bottom Chat Input Box */}
            <form
                onSubmit={handleSendMessage}
                className="px-4 py-3 border-t border-orange-500/20 bg-[#1f0a03] flex items-center gap-2.5"
            >
                <input
                    type="text"
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder={`Message ${selectedChat.name}...`}
                    disabled={sending}
                    className="flex-1 px-4 py-2.5 text-sm rounded-xl bg-black/35 border border-orange-500/20 text-white placeholder:text-orange-200/40 focus:outline-none focus:border-orange-400/60 transition-colors disabled:opacity-60"
                />
                <button
                    type="submit"
                    disabled={sending || !messageText.trim()}
                    className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-400 text-[#1c0a04] font-semibold text-sm flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                >
                    <span>{sending ? "Sending..." : "Send"}</span>
                    <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M5 12h14M12 5l7 7-7 7"
                        />
                    </svg>
                </button>
            </form>
        </div>
    );
};

export default ChatApp;
