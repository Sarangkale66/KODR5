import { useState } from "react";

const SAMPLE_CHATS = [
    {
        id: 1,
        type: "user",
        name: "Aarav Sharma",
        initials: "AS",
        lastMessage: "Hey, did you check the latest build?",
        time: "11:04 AM",
        unread: 2,
        online: true,
    },
    {
        id: 2,
        type: "group",
        name: "Design & Frontend",
        initials: "DF",
        lastSender: "Priya",
        lastMessage: "Updated the spacing on the login card",
        time: "10:42 AM",
        unread: 5,
        members: 8,
    },
    {
        id: 3,
        type: "user",
        name: "Meera Nair",
        initials: "MN",
        lastMessage: "Sounds good, let's sync after lunch.",
        time: "9:15 AM",
        unread: 0,
        online: false,
    },
    {
        id: 4,
        type: "group",
        name: "Weekend Plan",
        initials: "WP",
        lastSender: "Rohan",
        lastMessage: "Saturday 6 PM works for everyone?",
        time: "Yesterday",
        unread: 0,
        members: 5,
    },
    {
        id: 5,
        type: "user",
        name: "Kabir Verma",
        initials: "KV",
        lastMessage: "Sent you the notes on email.",
        time: "Yesterday",
        unread: 0,
        online: true,
    },
    {
        id: 6,
        type: "group",
        name: "Backend Crew",
        initials: "BC",
        lastSender: "Ananya",
        lastMessage: "OAuth callback is tested and working.",
        time: "Monday",
        unread: 1,
        members: 4,
    },
];

const SlideBar = () => {
    const [activeTab, setActiveTab] = useState("all");
    const [searchQuery, setSearchQuery] = useState("");
    const [selectedChatId, setSelectedChatId] = useState(1);

    const filteredChats = SAMPLE_CHATS.filter((chat) => {
        const matchesTab =
            activeTab === "all" ||
            (activeTab === "users" && chat.type === "user") ||
            (activeTab === "groups" && chat.type === "group");

        const matchesSearch = chat.name
            .toLowerCase()
            .includes(searchQuery.toLowerCase());

        return matchesTab && matchesSearch;
    });

    return (
        <aside className="w-full sm:w-80 md:w-96 h-screen flex flex-col bg-gradient-to-b from-[#2a0e04] via-[#1f0a03] to-[#160702] border-r border-orange-500/20 text-white select-none">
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
                        placeholder="Search chats or groups..."
                        className="w-full pl-9 pr-3 py-2 text-sm rounded-xl bg-black/30 border border-orange-500/20 text-white placeholder:text-orange-200/40 focus:outline-none focus:border-orange-400/60 transition-colors"
                    />
                </div>
            </div>

            {/* Filter Tabs */}
            <div className="px-3 pb-2 flex items-center gap-1.5">
                {[
                    { id: "all", label: "All" },
                    { id: "users", label: "Direct" },
                    { id: "groups", label: "Groups" },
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

            {/* Chat List */}
            <div className="flex-1 overflow-y-auto px-2 py-1 space-y-1">
                {filteredChats.length === 0 ? (
                    <p className="text-center text-xs text-orange-200/50 py-8">
                        No chats found
                    </p>
                ) : (
                    filteredChats.map((chat) => {
                        const isSelected = selectedChatId === chat.id;
                        const isGroup = chat.type === "group";

                        return (
                            <button
                                key={chat.id}
                                type="button"
                                onClick={() => setSelectedChatId(chat.id)}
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

                                    {!isGroup && chat.online && (
                                        <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 border-2 border-[#1f0a03]" />
                                    )}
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
                                            {chat.time}
                                        </span>
                                    </div>

                                    <div className="flex items-center justify-between gap-2 mt-0.5">
                                        <p className="text-xs text-orange-200/60 truncate">
                                            {isGroup && chat.lastSender
                                                ? `${chat.lastSender}: ${chat.lastMessage}`
                                                : chat.lastMessage}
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
