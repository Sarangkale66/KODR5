import { useEffect } from "react";
import { getMe } from "../api/auth.api"
import { useQuery } from '@tanstack/react-query'

const useAuth = () => {
    const { data } = useQuery({
        queryKey: ["me"],
        queryFn: getMe,
        retry: false,
        staleTime: 30 * 60 * 1000,
        gctime: 60 * 60 * 1000,
        refetchOnWindowFocus: false,
    });

    useEffect(()=>{
        // console.log(data);
    },[data])

    return null;
}

export default useAuth;