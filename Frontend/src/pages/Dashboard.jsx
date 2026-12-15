import { useState, useEffect } from "react";
import axios from "axios";
import banner from "../assets/utd-img/banner-1.png";
import christmasBanner from "../assets/utd-img/christmas.jpg";
import manchesterImg from "../assets/utd-img/img-1.png";
import img1 from "../assets/utd-img/img-2.png";
import img2 from "../assets/utd-img/img-3.png";
import img4 from "../assets/utd-img/img-4.png";
import img5 from "../assets/utd-img/img-5.png";
import img6 from "../assets/utd-img/img-6.png";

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
    <div>
      <img
        className="w-full w-full h-auto animate-slide"
        src={banners[currentIndex]}
        alt="utd-banner"
      />
      <button
        onClick={prevSlide}
        className="absolute left-4 top-2/5 p-3 rounded-full"
      >
        ❮
      </button>

      <button
        onClick={nextSlide}
        className="absolute right-4 top-2/5 p-3 rounded-full"
      >
        ❯
      </button>
      <br />
      <div className="contains-inline">
        <div className="card-group">
          <div className="card">
            <img src={manchesterImg} className="card-img-top" alt="..." />
            <div className="card-body">
              <h4 className="card-title">Card title</h4>
              <p className="card-text">
                This is a wider card with supporting text below as a natural
                lead-in to additional content. This content is a little bit
                longer.
              </p>
              <p className="card-text">
                <small className="fg-2">Last updated 3 mins ago</small>
              </p>
            </div>
          </div>
          <div className="card">
            <img src={img1} className="card-img-top" alt="..." />
            <div className="card-body">
              <h4 className="card-title">Card title</h4>
              <p className="card-text">
                This card has supporting text below as a natural lead-in to
                additional content.
              </p>
              <p className="card-text">
                <small className="fg-2">Last updated 3 mins ago</small>
              </p>
            </div>
          </div>
          <div className="card">
            <img src={img2} className="card-img-top" alt="..." />
            <div className="card-body">
              <h4 className="card-title">Card title</h4>
              <p className="card-text">
                This is a wider card with supporting text below as a natural
                lead-in to additional content. This card has even longer content
                than the first to show that equal height action.
              </p>
              <p className="card-text">
                <small className="fg-2">Last updated 3 mins ago</small>
              </p>
            </div>
          </div>
        </div>
        <div className="card-group">
          <div className="card">
            <img src={img4} className="card-img-top" alt="..." />
            <div className="card-body">
              <h4 className="card-title">Card title</h4>
              <p className="card-text">
                This is a wider card with supporting text below as a natural
                lead-in to additional content. This content is a little bit
                longer.
              </p>
              <p className="card-text">
                <small className="fg-2">Last updated 3 mins ago</small>
              </p>
            </div>
          </div>
          <div className="card">
            <img src={img6} className="card-img-top" alt="..." />
            <div className="card-body">
              <h4 className="card-title">Card title</h4>
              <p className="card-text">
                This card has supporting text below as a natural lead-in to
                additional content.
              </p>
              <p className="card-text">
                <small className="fg-2">Last updated 3 mins ago</small>
              </p>
            </div>
          </div>
          <div className="card">
            <img src={img5} className="card-img-top" alt="..." />
            <div className="card-body">
              <h4 className="card-title">Card title</h4>
              <p className="card-text">
                This is a wider card with supporting text below as a natural
                lead-in to additional content. This card has even longer content
                than the first to show that equal height action.
              </p>
              <p className="card-text">
                <small className="fg-2">Last updated 3 mins ago</small>
              </p>
            </div>
          </div>
        </div>
      </div>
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
