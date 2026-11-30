import { Outlet } from "react-router";
import useAuth from "../hook/useAuth";

const AppLayout = () => {
    useAuth();
    return <>
        <Outlet></Outlet> {/* Childern */}
    </>
}

export default AppLayout;