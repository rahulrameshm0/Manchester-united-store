import axios from "axios";
import { useEffect, useState } from "react";

export const Dashboard = () => {
    const [data, setData] = useState(null);

    useEffect(() => {
        axios.get("http://127.0.0.1:8000/api/dashboard/")
            .then((response) => {
                setData(response.data);
            })
            .catch((error) => {
                console.log(error);
            });
    }, []);

    return (
        <div>
            <h1>Dashboard</h1>
            {data && (
                <>
                <p>Total Users: {data.total_users}</p>
                <p>Total Orders: {data.total_orders}</p>
                </>
            )}
        </div>
    );
}

