import { useState, useEffect } from "react";
import axios from "axios";
import banner from "../assets/utd-img/banner-1.png"
import christmasBanner from "../assets/utd-img/christmas.jpg"

import { Swiper, SwiperSlide } from "swiper/react";
import { Navigation, Pagination, Autoplay } from "swiper/modules";

export const Dashboard = () => {
  const [data, setData] = useState(null);

  useEffect(() => {
    axios
      .get("http://127.0.0.1:8000/api/dashboard/")
      .then((response) => {
        setData(response.data);
      })

      .catch((error) => {
        console.log(error);
      });
  }, []);

  return <div className="flex overflow-x-auto snap-x snap-mandatory">
    <img className="w-full shrink-0 snap-center" src={banner} alt="utd-banner" />
    <img className="w-full shrink-0 snap-center" src={christmasBanner} alt="utd-banner" />

  </div>;
};

{
  /* {data && (
  <>
    <p>Total Users: {data.total_users}</p>
    <p>Total Orders: {data.total_orders}</p>
  </>
)} */
}
