// js/style.js - chọn phong cách trước khi trang vẽ. Mở với ?style=pixel hoặc ?style=toy, trình duyệt sẽ nhớ.
{
  const KEY = "smartnodes_style", asked = new URLSearchParams(location.search).get("style");
  if (asked === "pixel" || asked === "toy") localStorage.setItem(KEY, asked);
  if (localStorage.getItem(KEY) === "pixel") {
    document.documentElement.dataset.style = "pixel";
    const link = Object.assign(document.createElement("link"), { rel: "stylesheet", href: "css/pixel.css" });
    link.setAttribute("blocking", "render");
    document.head.append(link);
    import("./pixel/icons.js");
  }
}
