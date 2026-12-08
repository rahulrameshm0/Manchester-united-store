import { useState, useEffect } from "react";
import axios from "axios";
import banner from "../assets/utd-img/banner-1.png";
import christmasBanner from "../assets/utd-img/christmas.jpg";


export const Dashboard = () => {
  const banners = [banner, christmasBanner];
  const [currentIndex, setCurrentIndex] = useState(0);

  const nextSlide = () => {
    setCurrentIndex((prev) => (prev + 1) % banners.length);
  };

  const prevSlide = () => {
    setCurrentIndex((prev) => (prev - 1 + banners.length) % banners.length);
  };

  // useEffect(() => {
  //   axios
  //     .get("http://127.0.0.1:8000/api/dashboard/")
  //     .then((response) => {
  //       setData(response.data);
  //     })

  //     .catch((error) => {
  //       console.log(error);
  //     });
  // }, []);

  return (
    <div className="flex overflow-x-auto snap-x snap-mandatory">
      <img
        className="w-full w-full h-auto animate-slide"
        src={banners[currentIndex]}
        alt="utd-banner"
      />
      <button
        onClick={prevSlide}
        className="absolute left-4 top-1/2 bg-white p-3 rounded-full"
      >
        ❮
      </button>

      <button
        onClick={nextSlide}
        className="absolute right-4 top-1/2 bg-white p-3 rounded-full"
      >
        ❯
      </button>
    </div>
  );
};

{
  /* {data && (
  <>
    <p>Total Users: {data.total_users}</p>
    <p>Total Orders: {data.total_orders}</p>
  </>
)} */
}
