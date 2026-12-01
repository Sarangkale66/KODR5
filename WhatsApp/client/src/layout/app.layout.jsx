import { Outlet } from "react-router";
import useAuth from "../hook/useAuth";
import SlideBar from "../component/SlideBar";

const AppLayout = () => {
    useAuth();
    return (
        <div className="flex h-screen w-full bg-[#160702] overflow-hidden">
            <SlideBar />
            <main className="flex-1">
                <Outlet />
            </main>
        </div>
    );
};

export default AppLayout;
