const navbar = document.getElementById("navbar");
const logo = document.getElementById("navbar-logo");
const menuToggle = document.getElementById("menu-toggle");
const mobileMenu = document.getElementById("mobile-menu");
const menuClose = document.getElementById("menu-close");

// Scroll effect
window.addEventListener("scroll", () => {
  if (window.scrollY > 30) {
    navbar.classList.remove("bg-transparent", "text-white");
    navbar.classList.add("backdrop-blur", "shadow", "text-gray-700");
    logo.classList.remove("brightness-200");
    logo.classList.add("brightness-100");
  } else {
    navbar.classList.add("bg-transparent", "text-black");
    navbar.classList.remove("backdrop-blur", "shadow", "text-gray-700");
    logo.classList.add("brightness-200");
    logo.classList.remove("brightness-100");
  }
});

// Mobile menu toggle
menuToggle.addEventListener("click", () => {
  mobileMenu.classList.toggle("hidden");
  document.body.style.overflow = mobileMenu.classList.contains("hidden") ? "auto" : "hidden";
});

menuClose.addEventListener("click", () => {
  mobileMenu.classList.add("hidden");
  document.body.style.overflow = "auto";
});

// Placeholder modal actions
function openLogin() {
  alert("Open Login Modal (implement)");
}
function openRegister() {
  alert("Open Register Modal (implement)");
}
