import { Outlet } from "react-router";

const AppLayout = () => {
    return <>
        <Outlet></Outlet> {/* Childern */}
    </>
}

export default AppLayout;