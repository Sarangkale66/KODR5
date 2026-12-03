import { useState } from "react";
import { Outlet } from "react-router";
import useAuth from "../hook/useAuth";
import SlideBar from "../component/SlideBar";


// parent
const AppLayout = () => {
    useAuth();
    const [selectedChat, setSelectedChat] = useState(null);

    return (
        <div className="flex h-dvh w-full bg-[#160702] overflow-hidden">
            <SlideBar
                selectedChat={selectedChat}
                onSelectChat={setSelectedChat}
            />
            <main className="flex-1 h-full min-w-0">
                {/* props naam kaa concept nahi hota  */}
                <Outlet context={{ selectedChat, setSelectedChat }} />
            </main>
        </div>
    );
};

export default AppLayout;
