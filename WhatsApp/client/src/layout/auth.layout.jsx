import { Outlet } from "react-router";

const AuthLayout = () => {
    return <>
        <Outlet></Outlet> {/* Childern */}
    </>
}

export default AuthLayout;