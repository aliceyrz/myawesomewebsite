const photoViewer = document.querySelector("#photo-viewer");

if (photoViewer) {
  const viewerImage = photoViewer.querySelector("img");
  const counter = photoViewer.querySelector("#photo-count");
  const previous = photoViewer.querySelector("#photo-prev");
  const next = photoViewer.querySelector("#photo-next");

  let photos = [];
  let current = 0;

  function showPhoto(index) {
    current = (index + photos.length) % photos.length;
    viewerImage.src = photos[current].src;
    viewerImage.alt = photos[current].alt;
    counter.textContent = `${current + 1} / ${photos.length}`;
  }

  document.querySelectorAll(".photo-stack").forEach((stack) => {
    stack.addEventListener("click", () => {
      photos = [...stack.querySelectorAll("img")];
      previous.disabled = next.disabled = photos.length < 2;
      showPhoto(0);
      photoViewer.showModal();
    });
  });

  previous.addEventListener("click", () => showPhoto(current - 1));

  next.addEventListener("click", () => {
    if (current === photos.length - 1) {
      photoViewer.close();
      return;
    }

    showPhoto(current + 1);
  });
}

const cornerLink = document.querySelector(".corner");
const cornerSpace = document.querySelector(".corner-space");
const cornerImage = cornerLink?.querySelector("img");

if (cornerSpace && cornerImage) {
  const caption = cornerLink.querySelector("span");
  const gap = 12;
  const bandHeight = 3;
  const mask = document.createElement("canvas");
  const context = mask.getContext("2d", { willReadFrequently: true });
  let outline = [];
  let wrapFrame = 0;

  cornerSpace.style.float = "right";
  cornerSpace.style.shapeMargin = gap + "px";

  function updateCornerWrap() {
    wrapFrame = 0;

    const corner = cornerLink.getBoundingClientRect();
    const space = cornerSpace.getBoundingClientRect();
    const top = corner.top - space.top;
    const bottom = Math.max(0, corner.bottom - space.top);
    const width = Math.max(0, space.right - corner.left + gap);
    const imageLeft = corner.left - (space.right - width);
    const bands = outline.length
      ? outline
      : [{ top: 0, bottom: corner.height, left: 0 }];
    const edge = [];

    for (const band of bands) {
      const bandTop = Math.max(0, top + band.top);
      const bandBottom = Math.min(bottom, top + band.bottom);
      if (bandBottom <= bandTop) continue;

      const left = Math.min(width, Math.max(0, imageLeft + band.left));
      edge.push(left + "px " + bandTop + "px", left + "px " + bandBottom + "px");
    }

    cornerSpace.style.width = width + "px";
    cornerSpace.style.height = bottom + "px";

    if (edge.length) {
      edge.push(width + "px " + bottom + "px", width + "px " + Math.max(0, top) + "px");
    }

    cornerSpace.style.shapeOutside = edge.length && width
      ? "polygon(" + edge.join(", ") + ")"
      : "inset(100% 0 0)";
  }

  function scheduleCornerWrap() {
    if (!wrapFrame) wrapFrame = requestAnimationFrame(updateCornerWrap);
  }

  function traceCorner() {
    outline = [];
    scheduleCornerWrap();
    if (!context || !cornerImage.complete || !cornerImage.naturalWidth) return;

    const corner = cornerLink.getBoundingClientRect();
    if (!corner.width || !corner.height) return;

    mask.width = Math.ceil(corner.width);
    mask.height = Math.ceil(corner.height);

    const image = cornerImage.getBoundingClientRect();
    context.drawImage(
      cornerImage,
      image.left - corner.left,
      image.top - corner.top,
      image.width,
      image.height
    );

    if (caption) {
      const label = caption.getBoundingClientRect();
      context.fillRect(label.left - corner.left, label.top - corner.top, label.width, label.height);
    }

    let pixels;
    try {
      pixels = context.getImageData(0, 0, mask.width, mask.height).data;
    } catch (error) {
      if (error.name !== "SecurityError") throw error;
      return;
    }

    for (let top = 0; top < mask.height; top += bandHeight) {
      const bottom = Math.min(top + bandHeight, mask.height);
      let left = Infinity;

      for (let y = top; y < bottom; y++) {
        for (let x = 0; x < Math.min(left, mask.width); x++) {
          if (pixels[(y * mask.width + x) * 4 + 3] > 38) {
            left = x;
            break;
          }
        }
      }

      outline.push({ top, bottom, left });
    }
  }

  new ResizeObserver(traceCorner).observe(cornerLink);
  cornerImage.addEventListener("load", traceCorner);
  window.addEventListener("scroll", scheduleCornerWrap, { passive: true, capture: true });
  window.addEventListener("resize", scheduleCornerWrap);
  window.visualViewport?.addEventListener("scroll", scheduleCornerWrap, { passive: true });
  window.visualViewport?.addEventListener("resize", scheduleCornerWrap);
  traceCorner();
}