/**
 * [개선] 지정된 섹션 ID에 대한 커스텀 상품 개요 슬라이더를 초기화합니다. (Swiper 사용)
 * @param {string} sectionId - 초기화할 슬라이더를 포함하는 섹션의 ID.
 */
function initializeCustomProductOverviewSlider(sectionId) {
  const sliderSelector = '.custom-product-overview-slider-' + sectionId;
  const sliderElement = document.querySelector(sliderSelector);

  if (sliderElement && typeof Swiper === 'function') {
    const productSectionElement = document.querySelector(`.product[data-section-id="${sectionId}"]`);
    
    let swiperOptions = {
      loop: true,
      watchOverflow: true,
      pagination: {
        el: '.swiper-pagination',
        clickable: true,
      },
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
      },
      autoplay: {
        delay: 3000,
        disableOnInteraction: false,
      }
    };

    // 테마 설정에서 Swiper 옵션 동적으로 제어
    if (productSectionElement && productSectionElement.dataset) {
      if (productSectionElement.dataset.customSliderAutoplay === 'false') {
        swiperOptions.autoplay = false;
      }
      if (productSectionElement.dataset.customSliderSpeed) {
        swiperOptions.autoplay.delay = parseInt(productSectionElement.dataset.customSliderSpeed, 10) || 3000;
      }
      if (productSectionElement.dataset.customSliderDots === 'false') {
        swiperOptions.pagination = false;
      }
      if (productSectionElement.dataset.customSliderArrows === 'false') {
        swiperOptions.navigation = false;
      }
    }

    // 이미 초기화된 Swiper 인스턴스가 있다면 파괴
    if (sliderElement.swiper) {
      sliderElement.swiper.destroy(true, true);
    }
    
    new Swiper(sliderElement, swiperOptions);

  } else {
    // Swiper가 로드되지 않았을 경우를 대비한 폴백
    setTimeout(() => initializeCustomProductOverviewSlider(sectionId), 200);
  }
}


/**
 * [개선] '최근 본 상품' 추적과 슬라이더 초기화를 함께 처리하는 함수
 * @param {HTMLElement} sectionElement - '최근 본 상품' 섹션 요소
 */
function trackAndInitRecentlyViewed(sectionElement) {
  // 1. 상품 조회 기록 (localStorage에 저장)
  const bodyData = document.body.dataset;
  const templateName = bodyData.templateName;
  const currentProductHandle = bodyData.productHandle;

  if (templateName === 'product' && currentProductHandle) {
    const MAX_RECENTLY_VIEWED = 12; // 표시할 상품 수보다 넉넉하게 저장
    const storageKey = 'shopify_recently_viewed_handles';
    let viewedProducts = JSON.parse(localStorage.getItem(storageKey)) || [];
    viewedProducts = viewedProducts.filter(handle => handle !== currentProductHandle);
    viewedProducts.unshift(currentProductHandle);
    if (viewedProducts.length > MAX_RECENTLY_VIEWED) {
      viewedProducts = viewedProducts.slice(0, MAX_RECENTLY_VIEWED);
    }
    localStorage.setItem(storageKey, JSON.stringify(viewedProducts));
  }
  
  // 2. 슬라이더 초기화 (기존 로직과 통합)
  if (sectionElement.dataset.recentlyViewedProcessed === 'true') {
    return;
  }
  sectionElement.dataset.recentlyViewedProcessed = 'true';

  const productItemContainer = sectionElement.querySelector('.swiper-wrapper');
  if (!productItemContainer) {
    sectionElement.dataset.recentlyViewedProcessed = 'false';
    return;
  }
  
  productItemContainer.innerHTML = `<div class="swiper-slide placeholder-slide" style="width:100%;"><div style="display: flex; justify-content: center; align-items: center; min-height: 200px; padding: 20px;"><p>최근 본 상품을 불러오는 중입니다...</p></div></div>`;

  const recentlyViewedHandles = JSON.parse(localStorage.getItem('shopify_recently_viewed_handles')) || [];
  const limit = parseInt(sectionElement.dataset.limit) || 8;
  const handlesToFetch = recentlyViewedHandles.filter(handle => handle !== currentProductHandle).slice(0, limit);

  if (handlesToFetch.length === 0) {
    productItemContainer.innerHTML = `<div class="swiper-slide placeholder-slide" style="width:100%;"><div style="display: flex; justify-content: center; align-items: center; min-height: 200px; padding: 20px;"><p>최근 본 상품이 없습니다.</p></div></div>`;
    return;
  }
  
  // (Promise.all 이하 상품 정보 fetch 및 HTML 생성 로직은 기존과 동일하므로 생략 없이 그대로 사용)
  const fetchPromises = handlesToFetch.map(handle => {
    return fetch(`/products/${handle}.js`)
      .then(response => {
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return response.json();
      })
      .catch(error => {
        console.error('Recently Viewed: Error fetching product:', handle, error);
        return null; 
      });
  });

  Promise.all(fetchPromises)
    .then(productsData => {
      const validProducts = productsData.filter(product => product !== null);
      if (validProducts.length === 0) {
          productItemContainer.innerHTML = `<div class="swiper-slide placeholder-slide" style="width:100%;"><div style="display: flex; justify-content: center; align-items: center; min-height: 200px; padding: 20px;"><p>최근 본 상품 정보를 가져오지 못했습니다.</p></div></div>`;
          return; 
      }

      let productSlidesHtml = '';
      validProducts.forEach((product) => {
        // ... (기존 상품 카드 HTML 생성 로직은 여기에 그대로 유지됩니다)
        const prod = product;
        let current_variant = prod.variants && prod.variants.length > 0 ? prod.variants.find(v => v.available) || prod.variants[0] : { id: null, price: prod.price, compare_at_price: prod.compare_at_price };
        if (!current_variant) current_variant = { id: null, price: prod.price, compare_at_price: prod.compare_at_price };
        const productUrl = `/products/${prod.handle}`;
        const productTitleEscaped = prod.title.replace(/"/g, '&quot;').replace(/'/g, '&#39;');
        let baseImageUrl = (prod.featured_image && typeof prod.featured_image === 'string') ? prod.featured_image.split('?')[0] : (prod.media && prod.media.length > 0 && prod.media[0].src ? prod.media[0].src.split('?')[0] : '');
        let imageUrl = baseImageUrl ? (baseImageUrl.startsWith('http') ? baseImageUrl : 'https:' + baseImageUrl) : 'https://cdn.shopify.com/s/files/1/0533/2089/files/placeholder-images-image_large.png';
        let imageSrcset = baseImageUrl ? [150, 300, 450, 600, 800].map(w => `${imageUrl}?width=${w} ${w}w`).join(', ') : '';
        let show_multiple_images = false;
        let second_image_src = imageUrl, secondImageSrcset = imageSrcset;
        if (prod.media && prod.media.length > 1 && prod.media[1].src) { 
            show_multiple_images = true;
            let secondBaseImageUrl = prod.media[1].src.split('?')[0];
            second_image_src = secondBaseImageUrl.startsWith('http') ? secondBaseImageUrl : 'https:' + secondBaseImageUrl;
            secondImageSrcset = [150, 300, 450, 600, 800].map(w => `${second_image_src}?width=${w} ${w}w`).join(', ');
        }
        const price = new Intl.NumberFormat(document.documentElement.lang, { style: 'currency', currency: Shopify.currency.active }).format(current_variant.price / 100);
        let compareAtPriceHtml = '';
        if (current_variant.compare_at_price && parseFloat(current_variant.compare_at_price) > parseFloat(current_variant.price)) {
            const compareAtPriceFormatted = new Intl.NumberFormat(document.documentElement.lang, { style: 'currency', currency: Shopify.currency.active }).format(current_variant.compare_at_price / 100);
            compareAtPriceHtml = `<s class="t-subdued">${compareAtPriceFormatted}</s>`;
        }
        const desktopColumnsForCalc = parseInt(sectionElement.dataset.columnsDesktop) || 4;
        const mobileColumnsForCalc = parseInt(sectionElement.dataset.columnsMobile) || 2;
        let imageSizesAttributeJS = `(max-width: 720px) calc((90vw - 12px) / ${mobileColumnsForCalc === 1 ? 1 : 2}), (max-width: 1400px) calc((93.4vw - (12px * 3)) / ${desktopColumnsForCalc}), ${1400/desktopColumnsForCalc}px`;
        productSlidesHtml += `<div class="featured-collection-slider__product carousel__slide swiper-slide"><div class="product-item animation animation--item"><div class="product-item__inner"><div class="product-item__media ${show_multiple_images ? 'product-item__media--multiple-images' : ''}" style="position: relative; overflow: visible;"><a class="product-item__image-link" href="${productUrl}" aria-label="${productTitleEscaped}" style="position: relative;"><div class="image product-item__image product-item__image--one aspect-ratio--square animation--lazy-load" style="--object-fit: cover;"><img alt="${productTitleEscaped}" class="image__img" loading="lazy" width="600" height="600" src="${imageUrl}?width=600" srcset="${imageSrcset}" sizes="${imageSizesAttributeJS}" onload="this.parentElement.classList.add('loaded')"></div>${show_multiple_images ? `<div class="image product-item__image product-item__image--two aspect-ratio--square" style="--object-fit: cover;"><img alt="" class="image__img" loading="lazy" width="600" height="600" src="${second_image_src}?width=600" srcset="${secondImageSrcset}" sizes="${imageSizesAttributeJS}" onload="this.parentElement.classList.add('loaded')"></div>` : ''}</a><div class="product-badges product-badges--position-top product-badges--position-left">${compareAtPriceHtml ? '<div class="product-badge product-badge--sale">SALE</div>' : ''}</div></div><div class="product-item__meta"><div class="product-item__text ta-c "><h4 class="ff-body product-item__product-title fs-product-card-title"><a href="${productUrl}">${prod.title}</a></h4><p class="product-item__price">${compareAtPriceHtml} <span class="sale">${price}</span></p></div></div></div></div></div>`;
      }); 

      productItemContainer.innerHTML = productSlidesHtml;
      const swiperContainerElement = sectionElement.querySelector('.featured-collection-slider__content.carousel.swiper');
      
      setTimeout(function() {
        if (swiperContainerElement && typeof Swiper === 'function') {
          if (swiperContainerElement.swiper) {
            swiperContainerElement.swiper.destroy(true, true);
          }
          const slidesPerViewMobile = parseInt(sectionElement.dataset.columnsMobile) || 2;
          const slidesPerViewDesktop = parseInt(sectionElement.dataset.columnsDesktop) || 4;
          new Swiper(swiperContainerElement, {
            slidesPerView: slidesPerViewMobile,
            slidesPerGroup: slidesPerViewMobile,
            spaceBetween: 15,
            loop: false,
            watchOverflow: true,
            navigation: {
              nextEl: sectionElement.querySelector('.carousel__navigation-button--forward'),
              prevEl: sectionElement.querySelector('.carousel__navigation-button--back'),
              disabledClass: 'swiper-button-disabled',
            },
            breakpoints: { 769: { slidesPerView: slidesPerViewDesktop, slidesPerGroup: slidesPerViewDesktop, spaceBetween: 20 }},
            observer: true,
            observeParents: true,
          });
        }
      }, 100);
    })
    .catch(error => {
        console.error('Recently Viewed: Error during product processing:', error); 
        productItemContainer.innerHTML = `<div class="swiper-slide placeholder-slide" style="width:100%;"><div style="display: flex; justify-content: center; align-items: center; min-height: 200px; padding: 20px;"><p>상품 정보를 처리하는 중 오류가 발생했습니다.</p></div></div>`;
        sectionElement.dataset.recentlyViewedProcessed = 'false';
    });
}


// --- Shopify 이벤트 리스너 및 DOMContentLoaded 핸들러 ---
document.addEventListener('shopify:section:load', function(event) {
  const sectionContainer = event.target;
  if (!sectionContainer.matches || !sectionContainer.dataset) return;

  const sectionId = event.detail?.sectionId;
  if (sectionId && sectionContainer.querySelector('.custom-product-overview-slider-' + sectionId)) {
    setTimeout(() => initializeCustomProductOverviewSlider(sectionId), 250);
  }
  
  if (sectionContainer.dataset.sectionType === 'featured-collection-slider' && sectionContainer.dataset.recommendationMode === 'recently_viewed') {
    trackAndInitRecentlyViewed(sectionContainer);
  }
});

document.addEventListener('DOMContentLoaded', function() {
  // 상품 페이지의 커스텀 슬라이더 초기화
  const productSections = document.querySelectorAll('.product[data-section-id][data-section-type="product"]');
  productSections.forEach(function(section) {
    const sectionId = section.dataset.sectionId;
    if (section.querySelector('.custom-product-overview-slider-' + sectionId)) {
      initializeCustomProductOverviewSlider(sectionId);
    }
  });

  // '최근 본 상품' 추적 및 슬라이더 초기화
  const recentlyViewedSections = document.querySelectorAll('[data-section-type="featured-collection-slider"][data-recommendation-mode="recently_viewed"]');
  recentlyViewedSections.forEach(section => {
    trackAndInitRecentlyViewed(section);
  });
  // 상품 페이지가 아닌 곳에서도 상품 추적 함수를 한번 실행해줍니다.
  if (!document.body.dataset.templateName || document.body.dataset.templateName !== 'product') {
      trackAndInitRecentlyViewed(document.body);
  }
});

// --- Phase 4: Smooth Scrolling Animations ---
document.addEventListener('DOMContentLoaded', () => {
  // Check if the scroll animation setting is enabled
  if (!document.body.classList.contains('scroll-animations-enabled')) {
    // If not enabled, make all sections visible immediately to prevent them from being hidden
    document.querySelectorAll('.shopify-section').forEach(section => {
      section.classList.add('is-visible');
    });
    return;
  }

  const observerOptions = {
    root: null,
    rootMargin: '0px',
    threshold: 0.1 // The section is considered "visible" when 10% of it is in the viewport
  };

  const observer = new IntersectionObserver((entries, observer) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target); // Animate only once
      }
    });
  }, observerOptions);

  // Observe all sections
  document.querySelectorAll('.shopify-section').forEach(section => {
    observer.observe(section);
  });
});