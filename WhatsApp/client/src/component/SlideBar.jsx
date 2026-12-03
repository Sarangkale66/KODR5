import { useEffect, useState } from "react";
import {
    createChat,
    getChats,
    joinGroupChat,
    markChatAsRead,
    searchUsersAndGroups,
} from "../api/chat.api.js";

const formatChatTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    if (Number.isNaN(date.getTime())) return "";

    const now = new Date();
    const isToday = date.toDateString() === now.toDateString();

    const yesterday = new Date(now);
    yesterday.setDate(now.getDate() - 1);
    const isYesterday = date.toDateString() === yesterday.toDateString();

    if (isToday) {
        return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    }
    if (isYesterday) {
        return "Yesterday";
    }
    return date.toLocaleDateString([], { day: "2-digit", month: "short" });
};

const SlideBar = ({ selectedChat, onSelectChat }) => {
    const [chats, setChats] = useState([]);
    const [searchResults, setSearchResults] = useState([]);
    const [activeTab, setActiveTab] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    const isSearching = searchQuery.trim().length > 0;

    useEffect(() => {
        let isCancelled = false;

        const timer = setTimeout(async () => {
            try {
                setLoading(true);
                setError("");

                if (isSearching) {
                    const params = {
                        type: activeTab,
                        search: searchQuery.trim(),
                    };
                    const res = await searchUsersAndGroups(params);
                    if (!isCancelled) {
                        setSearchResults(res.data?.data || []);
                    }
                } else {
                    const params = {};
                    if (activeTab !== "all") params.type = activeTab;
                    const res = await getChats(params);
                    if (!isCancelled) {
                        setChats(res.data?.data || []);
                    }
                }
            } catch (err) {
                if (!isCancelled) {
                    setError(err.response?.data?.message || "Failed to load chats");
                }
            } finally {
                if (!isCancelled) {
                    setLoading(false);
                }
            }
        }, 250);

        return () => {
            isCancelled = true;
            clearTimeout(timer);
        };
    }, [activeTab, searchQuery, isSearching]);

    const handleSelectChat = async (chat) => {
        onSelectChat?.(chat);

        if (chat.unread > 0) {
            setChats((prev) =>
                prev.map((item) =>
                    item._id === chat._id ? { ...item, unread: 0 } : item
                )
            );
            try {
                await markChatAsRead(chat._id);
            } catch {
                // ignore read-status sync error in UI
            }
        }
    };

    const handleSelectSearchResult = async (item) => {
        try {
            setError("");
            if (item.type === "user") {
                const res = await createChat({
                    type: "user",
                    receiverId: item._id,
                });
                const createdChat = res.data?.data;
                if (createdChat?._id) {
                    onSelectChat?.({
                        _id: createdChat._id,
                        type: "user",
                        name: item.name,
                        initials: createdChat.initials || item.initials,
                        membersCount: 2,
                    });
                }
            } else {
                await joinGroupChat(item._id);
                onSelectChat?.({
                    _id: item._id,
                    type: "group",
                    name: item.name,
                    initials: item.initials,
                    membersCount: item.membersCount,
                });
            }
            setSearchQuery("");
        } catch (err) {
            setError(err.response?.data?.message || "Failed to open chat");
        }
    };

    const listItems = isSearching ? searchResults : chats;

    return (
        <aside className="w-full sm:w-80 md:w-96 h-full flex flex-col bg-gradient-to-b from-[#2a0e04] via-[#1f0a03] to-[#160702] border-r border-orange-500/20 text-white select-none">
            {/* Header */}
            <div className="px-4 py-4 flex items-center justify-between border-b border-orange-500/15">
                <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-orange-600/20 border border-orange-500/30 flex items-center justify-center">
                        <svg
                            className="w-5 h-5 text-orange-400"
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
                    <h1 className="text-lg font-semibold tracking-tight text-white">
                        Chats
                    </h1>
                </div>
            </div>

            {/* Search */}
            <div className="px-3 pt-3 pb-2">
                <div className="relative flex items-center">
                    <svg
                        className="w-4 h-4 text-orange-200/50 absolute left-3 pointer-events-none"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                    >
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2"
                            d="M21 21l-4.35-4.35M16.65 10.5a6.15 6.15 0 11-12.3 0 6.15 6.15 0 0112.3 0z"
                        />
                    </svg>
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search users or groups..."
                        className="w-full pl-9 pr-8 py-2 text-sm rounded-xl bg-black/30 border border-orange-500/20 text-white placeholder:text-orange-200/40 focus:outline-none focus:border-orange-400/60 transition-colors"
                    />
                    {isSearching && (
                        <button
                            type="button"
                            onClick={() => setSearchQuery("")}
                            className="absolute right-2.5 text-xs text-orange-200/60 hover:text-white cursor-pointer"
                            aria-label="Clear search"
                        >
                            ✕
                        </button>
                    )}
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="px-3 pb-2 flex items-center gap-1.5">
                {[
                    { id: "all", label: "All" },
                    { id: "user", label: "Direct" },
                    { id: "group", label: "Groups" },
                ].map((tab) => {
                    const isActive = activeTab === tab.id;
                    return (
                        <button
                            key={tab.id}
                            type="button"
                            onClick={() => setActiveTab(tab.id)}
                            className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                                isActive
                                    ? "bg-orange-600/30 text-orange-200 border border-orange-500/40"
                                    : "bg-black/20 text-orange-200/60 border border-transparent hover:bg-black/35 hover:text-orange-100"
                            }`}
                        >
                            {tab.label}
                        </button>
                    );
                })}
            </div>

            {/* Chat / Search List */}
            <div className="flex-1 min-h-0 overflow-y-auto px-2 py-1 space-y-1">
                {loading ? (
                    <p className="text-center text-xs text-orange-200/50 py-8">
                        {isSearching ? "Searching..." : "Loading chats..."}
                    </p>
                ) : error ? (
                    <p className="text-center text-xs text-orange-300/80 py-8">
                        {error}
                    </p>
                ) : listItems.length === 0 ? (
                    <p className="text-center text-xs text-orange-200/50 py-8">
                        {isSearching ? "No matching users or groups" : "No chats found"}
                    </p>
                ) : isSearching ? (
                    listItems.map((item) => {
                        const isGroup = item.type === "group";
                        return (
                            <button
                                key={`${item.type}-${item._id}`}
                                type="button"
                                onClick={() => handleSelectSearchResult(item)}
                                className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left border border-transparent hover:bg-black/25 transition-colors cursor-pointer"
                            >
                                <div
                                    className={`w-11 h-11 rounded-full shrink-0 flex items-center justify-center text-sm font-semibold border ${
                                        isGroup
                                            ? "bg-amber-900/40 border-amber-500/30 text-amber-200"
                                            : "bg-orange-900/50 border-orange-500/30 text-orange-200"
                                    }`}
                                >
                                    {item.initials}
                                </div>
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-medium text-white truncate">
                                            {item.name}
                                        </span>
                                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-orange-600/20 text-orange-300 border border-orange-500/30 shrink-0">
                                            {isGroup ? "Group" : "User"}
                                        </span>
                                    </div>
                                    <p className="text-xs text-orange-200/60 truncate mt-0.5">
                                        {isGroup
                                            ? `${item.membersCount || 0} members`
                                            : item.email}
                                    </p>
                                </div>
                            </button>
                        );
                    })
                ) : (
                    listItems.map((chat) => {
                        const isSelected = selectedChat?._id === chat._id;
                        const isGroup = chat.type === "group";

                        return (
                            <button
                                key={chat._id}
                                type="button"
                                onClick={() => handleSelectChat(chat)}
                                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-left transition-colors cursor-pointer ${
                                    isSelected
                                        ? "bg-orange-600/20 border border-orange-500/30"
                                        : "border border-transparent hover:bg-black/25"
                                }`}
                            >
                                {/* Avatar */}
                                <div className="relative shrink-0">
                                    <div
                                        className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-semibold border ${
                                            isGroup
                                                ? "bg-amber-900/40 border-amber-500/30 text-amber-200"
                                                : "bg-orange-900/50 border-orange-500/30 text-orange-200"
                                        }`}
                                    >
                                        {isGroup ? (
                                            <svg
                                                className="w-5 h-5 text-amber-300"
                                                fill="none"
                                                stroke="currentColor"
                                                viewBox="0 0 24 24"
                                            >
                                                <path
                                                    strokeLinecap="round"
                                                    strokeLinejoin="round"
                                                    strokeWidth="1.8"
                                                    d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"
                                                />
                                            </svg>
                                        ) : (
                                            chat.initials
                                        )}
                                    </div>
                                </div>

                                {/* Chat Info */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <span className="text-sm font-medium text-white truncate">
                                            {chat.name}
                                        </span>
                                        <span
                                            className={`text-[11px] shrink-0 ${
                                                chat.unread > 0
                                                    ? "text-orange-400 font-medium"
                                                    : "text-orange-200/45"
                                            }`}
                                        >
                                            {formatChatTime(chat.time)}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 mt-0.5">
                                        <p className="text-xs text-orange-200/60 truncate">
                                            {isGroup && chat.lastSender
                                                ? `${chat.lastSender}: ${chat.lastMessage}`
                                                : chat.lastMessage || "No messages yet"}
                                        </p>

                                        {chat.unread > 0 && (
                                            <span className="shrink-0 min-w-[18px] h-[18px] px-1.5 rounded-full bg-orange-500 text-[#1c0a04] text-[11px] font-bold flex items-center justify-center">
                                                {chat.unread}
                                            </span>
                                        )}
                                    </div>
                                </div>
                            </button>
                        );
                    })
                )}
            </div>
        </aside>
    );
};

export default SlideBar;
