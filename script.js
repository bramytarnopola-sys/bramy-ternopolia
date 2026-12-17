import { client, urlFor } from './sanity.js';

function preloadImage(url, onLoad) {
  if (!url) return;
  const img = new Image();
  img.onload = () => onLoad(url);
  img.src = url;
}

async function fetchSanityData() {
  try {
    const homepage = await client.fetch(`*[_type == "homepage"][0]`);
    const projects = await client.fetch(`*[_type == "project"] | order(_createdAt asc)`);
    const instagramPosts = await client.fetch(`*[_type == "instagramPost"] | order(order asc, _createdAt desc)[0...10]`);
    if (homepage) {
      if (homepage.header) {
        if (homepage.header.logoDesktop) {
          const dLogo = document.getElementById('header-logo-desktop');
          if (dLogo) {
            preloadImage(urlFor(homepage.header.logoDesktop).url(), (url) => {
              dLogo.src = url;
            });
          }
        }
        if (homepage.header.logoMobile) {
          const mLogo = document.getElementById('header-logo-mobile');
          if (mLogo) {
            preloadImage(urlFor(homepage.header.logoMobile).url(), (url) => {
              mLogo.src = url;
            });
          }
        }

        // Dynamic Navigation links
        if (homepage.header.navItems && homepage.header.navItems.length > 0) {
          const dList = document.getElementById('nav-desktop-list');
          const mList = document.getElementById('nav-mobile-list');

          if (dList && mList) {
            const dFrag = document.createDocumentFragment();
            const mFrag = document.createDocumentFragment();

            homepage.header.navItems.forEach(item => {
              if (item.text && item.link) {
                // Desktop link
                const dLi = document.createElement('li');
                const dLink = document.createElement('a');
                dLink.href = item.link;
                dLink.className = 'hover:opacity-70 transition-all duration-300 ease-in-out';
                dLink.textContent = item.text;
                dLi.appendChild(dLink);
                dFrag.appendChild(dLi);

                // Mobile link
                const mLi = document.createElement('li');
                const mLink = document.createElement('a');
                mLink.href = item.link;
                mLink.className = 'mobile-link hover:opacity-70';
                mLink.textContent = item.text;
                mLi.appendChild(mLink);
                mFrag.appendChild(mLi);
              }
            });

            dList.replaceChildren(dFrag);
            mList.replaceChildren(mFrag);

            // Re-attach mobile menu listeners for new links
            mList.querySelectorAll('.mobile-link').forEach((link) => {
              link.addEventListener('click', () => {
                if (isMenuOpen) toggleMenu();
              });
            });
          }
        }

        if (homepage.header.navItemSupport) {
          const dSup = document.getElementById('nav-desktop-support');
          const mSup = document.getElementById('nav-mobile-support');
          if (homepage.header.navItemSupport.text) {
            dSup.textContent = homepage.header.navItemSupport.text;
            mSup.textContent = homepage.header.navItemSupport.text;
            dSup.classList.remove('hidden');
            mSup.classList.remove('hidden');
          }
          if (homepage.header.navItemSupport.link) {
            dSup.href = homepage.header.navItemSupport.link;
            mSup.href = homepage.header.navItemSupport.link;
          }
        }
      }

      if (homepage.hero) {
        const heroSection = document.getElementById('hero-section');
        if (homepage.hero.sectionId && heroSection) heroSection.id = homepage.hero.sectionId;
        if (homepage.hero.title) document.getElementById('hero-title').textContent = homepage.hero.title;
        if (homepage.hero.description) document.getElementById('hero-desc').textContent = homepage.hero.description;
        if (homepage.hero.buttonText) document.getElementById('hero-btn').textContent = homepage.hero.buttonText;
        if (homepage.hero.buttonLink) document.getElementById('hero-btn').href = homepage.hero.buttonLink;
        if (homepage.hero.backgroundImage && heroSection) {
          preloadImage(urlFor(homepage.hero.backgroundImage).width(1920).url(), (url) => {
            heroSection.style.backgroundImage = `url(${url})`;
          });
        }
      }

      if (homepage.about) {
        const aboutSection = document.getElementById('about');
        if (homepage.about.sectionId && aboutSection) aboutSection.id = homepage.about.sectionId;
        if (homepage.about.title) document.getElementById('about-title').textContent = homepage.about.title;
        if (homepage.about.description) document.getElementById('about-desc').textContent = homepage.about.description;
        if (homepage.about.image) {
          const aboutImg = document.getElementById('about-img');
          if (aboutImg) {
            preloadImage(urlFor(homepage.about.image).width(800).url(), (url) => {
              aboutImg.src = url;
            });
          }
        }
      }

      if (homepage.instagram) {
        if (homepage.instagram.text) document.getElementById('insta-text').textContent = homepage.instagram.text;
      }

      if (homepage.projectsText) {
        const projectsSection = document.getElementById('projects');
        if (homepage.projectsText.sectionId && projectsSection) projectsSection.id = homepage.projectsText.sectionId;
        if (homepage.projectsText.title) document.getElementById('projects-title').textContent = homepage.projectsText.title;
        if (homepage.projectsText.description) document.getElementById('projects-desc').textContent = homepage.projectsText.description;
      }

      if (homepage.restore) {
        const restoreSection = document.getElementById('restore-section');
        if (homepage.restore.sectionId && restoreSection) restoreSection.id = homepage.restore.sectionId;
        if (homepage.restore.title) document.getElementById('restore-title').textContent = homepage.restore.title;
        if (homepage.restore.description) document.getElementById('restore-desc').textContent = homepage.restore.description;
        if (homepage.restore.buttonText) document.getElementById('restore-btn').textContent = homepage.restore.buttonText;
        if (homepage.restore.buttonLink) document.getElementById('restore-btn').href = homepage.restore.buttonLink;
        if (homepage.restore.backgroundImage && restoreSection) {
          preloadImage(urlFor(homepage.restore.backgroundImage).width(1920).url(), (url) => {
            restoreSection.style.backgroundImage = `url(${url})`;
          });
        }
      }

      if (homepage.events) {
        const eventsSection = document.getElementById('events');
        if (homepage.events.sectionId && eventsSection) eventsSection.id = homepage.events.sectionId;
        if (homepage.events.title) document.getElementById('events-title').textContent = homepage.events.title;
        if (homepage.events.description) document.getElementById('events-desc').textContent = homepage.events.description;
        if (homepage.events.gallery && homepage.events.gallery.length === 6) {
          const g = homepage.events.gallery;
          document.getElementById('events-gallery').innerHTML = `
            <div class="grid grid-rows-[45fr_55fr] gap-4 md:gap-6 h-112.5 md:h-175 lg:h-200">
              <div class="min-h-0 overflow-hidden"><img loading="lazy" src="${urlFor(g[0]).height(800).format('webp').url()}" class="w-full h-full object-cover" alt="event" /></div>
              <div class="min-h-0 overflow-hidden"><img loading="lazy" src="${urlFor(g[1]).height(1000).format('webp').url()}" class="w-full h-full object-cover" alt="event" /></div>
            </div>
            <div class="grid grid-rows-[55fr_45fr] gap-4 md:gap-6 h-112.5 md:h-175 lg:h-200">
              <div class="min-h-0 overflow-hidden"><img loading="lazy" src="${urlFor(g[2]).height(1000).format('webp').url()}" class="w-full h-full object-cover" alt="event" /></div>
              <div class="min-h-0 overflow-hidden"><img loading="lazy" src="${urlFor(g[3]).height(800).format('webp').url()}" class="w-full h-full object-cover" alt="event" /></div>
            </div>
            <div class="col-span-2 md:col-span-1 grid grid-cols-2 md:grid-cols-1 md:grid-rows-[45fr_55fr] gap-4 md:gap-6 h-62.5 md:h-175 lg:h-200">
              <div class="min-h-0 min-w-0 overflow-hidden"><img loading="lazy" src="${urlFor(g[4]).height(800).format('webp').url()}" class="w-full h-full object-cover" alt="event" /></div>
              <div class="min-h-0 min-w-0 overflow-hidden"><img loading="lazy" src="${urlFor(g[5]).height(1000).format('webp').url()}" class="w-full h-full object-cover" alt="event" /></div>
            </div>
          `;
        }
      }

      if (homepage.futureEvents) {
        const futureSection = document.getElementById('future-events');
        if (homepage.futureEvents.sectionId && futureSection) futureSection.id = homepage.futureEvents.sectionId;
        if (homepage.futureEvents.title) document.getElementById('future-events-title').textContent = homepage.futureEvents.title;
      }

      if (homepage.merch) {
        const merchSection = document.getElementById('merch');
        if (homepage.merch.sectionId && merchSection) merchSection.id = homepage.merch.sectionId;
        if (homepage.merch.title) document.getElementById('merch-title').textContent = homepage.merch.title;
        if (homepage.merch.description) document.getElementById('merch-desc').textContent = homepage.merch.description;
      }

      if (homepage.map) {
        const mapSection = document.getElementById('map');
        if (homepage.map.sectionId && mapSection) mapSection.id = homepage.map.sectionId;
        if (homepage.map.title) document.getElementById('map-section-title').innerHTML = homepage.map.title.replace(/\n/g, '<br/>');
        if (homepage.map.description) document.getElementById('map-section-desc').textContent = homepage.map.description;
      }

      if (homepage.support) {
        const supportSection = document.getElementById('support');
        if (homepage.support.sectionId && supportSection) supportSection.id = homepage.support.sectionId;
        if (homepage.support.title) document.getElementById('support-title').textContent = homepage.support.title;
        if (homepage.support.description) document.getElementById('support-desc').textContent = homepage.support.description;
        if (homepage.support.patreon) {
          const btn = document.getElementById('support-patreon');
          if (homepage.support.patreon.link) btn.href = homepage.support.patreon.link;
          if (homepage.support.patreon.text) btn.textContent = homepage.support.patreon.text;
        }
        if (homepage.support.mono) {
          const btn = document.getElementById('support-mono');
          if (homepage.support.mono.link) btn.href = homepage.support.mono.link;
          if (homepage.support.mono.text) btn.textContent = homepage.support.mono.text;
        }
        if (homepage.support.backgroundImage && supportSection) {
          preloadImage(urlFor(homepage.support.backgroundImage).width(1920).url(), (url) => {
            supportSection.style.backgroundImage = `url(${url})`;
          });
        }
      }

      if (homepage.footer) {
        if (homepage.footer.logo) {
          const logoUrl = urlFor(homepage.footer.logo).width(200).url();
          const fLogo = document.getElementById('footer-logo');
          if (fLogo) fLogo.src = logoUrl;
        }
        if (homepage.footer.description) document.getElementById('footer-desc').textContent = homepage.footer.description;
        if (homepage.footer.facebook) document.getElementById('footer-fb').href = homepage.footer.facebook;
        if (homepage.footer.facebookIcon) {
          const fbIcon = document.getElementById('footer-fb-icon');
          if (fbIcon) fbIcon.src = urlFor(homepage.footer.facebookIcon).width(100).url();
        }

        if (homepage.footer.youtube) document.getElementById('footer-yt').href = homepage.footer.youtube;
        if (homepage.footer.youtubeIcon) {
          const ytIcon = document.getElementById('footer-yt-icon');
          if (ytIcon) ytIcon.src = urlFor(homepage.footer.youtubeIcon).width(100).url();
        }

        if (homepage.footer.instagram) document.getElementById('footer-ig').href = homepage.footer.instagram;
        if (homepage.footer.instagramIcon) {
          const igIcon = document.getElementById('footer-ig-icon');
          if (igIcon) igIcon.src = urlFor(homepage.footer.instagramIcon).width(100).url();
        }

        if (homepage.footer.copyright) document.getElementById('footer-copyright').textContent = homepage.footer.copyright;
        if (homepage.footer.privacy) {
          const p = document.getElementById('footer-privacy');
          if (homepage.footer.privacy.text) p.textContent = homepage.footer.privacy.text;
          if (homepage.footer.privacy.link) p.href = homepage.footer.privacy.link;
        }
        if (homepage.footer.terms) {
          const t = document.getElementById('footer-terms');
          if (homepage.footer.terms.text) t.textContent = homepage.footer.terms.text;
          if (homepage.footer.terms.link) t.href = homepage.footer.terms.link;
        }
      }
    }

    if (projects && projects.length > 0) {
      const wrapper = document.getElementById('projects-wrapper-1');
      if (wrapper) {
        wrapper.innerHTML = projects.map((proj, index) => {
          if (proj.image) {
            return `
              <div class="swiper-slide relative cursor-pointer project-slide" data-index="${index}">
                <img loading="lazy" src="${urlFor(proj.image).height(1000).format('webp').url()}" class="w-full h-56 lg:h-113 object-cover transition-transform duration-300 hover:scale-105" alt="${proj.title || 'Project'}" />
                <div class="absolute inset-0 bg-black/20 pointer-events-none"></div>
                <p class="text-xl lg:text-4xl font-bold absolute bottom-2 lg:bottom-7 left-2 lg:left-7 right-2 lg:right-7 drop-shadow-md text-white">${proj.title || ''}</p>
              </div>
            `;
          }
          return '';
        }).join('');

        // Add click listeners to open modal
        document.querySelectorAll('.project-slide').forEach(slide => {
          slide.addEventListener('click', () => {
            const idx = slide.getAttribute('data-index');
            openProjectModal(projects[idx]);
          });
        });
      }
    }

    if (instagramPosts && instagramPosts.length > 0) {
      const wrapper = document.getElementById('insta-wrapper');
      if (wrapper) {
        wrapper.innerHTML = instagramPosts.map(post => {
          if (post.image) {
            return `
              <div class="swiper-slide w-[288px]!">
                <a href="${post.link || '#'}" target="_blank" class="block w-full h-full">
                  <img loading="lazy" src="${urlFor(post.image).height(800).format('webp').url()}" alt="${post.title || 'Instagram'}" class="w-full h-90.5 object-cover" />
                </a>
              </div>
            `;
          }
          return '';
        }).join('');
      }
    }

    const futureEventDocs = await client.fetch(`*[_type == "futureEvent"] | order(order asc, _createdAt desc)`);
    const wrapper = document.getElementById('future-events-wrapper');
    if (futureEventDocs && futureEventDocs.length > 0) {
      if (wrapper) {
        wrapper.innerHTML = futureEventDocs.map((slide, index) => `
          <div class="swiper-slide h-auto!">
            <article class="group future-event-card cursor-pointer h-full flex flex-col bg-[#EAE8E4] rounded-2xl overflow-hidden shadow-sm transition-shadow duration-300 hover:shadow-md" data-index="${index}">
              <div class="relative w-full aspect-4/5 bg-white/60 overflow-hidden">
                <img loading="lazy" src="${slide.image ? urlFor(slide.image).width(1200).format('webp').url() : ''}" class="w-full h-full object-contain transition-transform duration-300 group-hover:scale-[1.02]" alt="${slide.title || 'Анонс події'}" />
                ${slide.date ? `<span class="bg-black/75 text-white backdrop-blur-sm text-sm lg:text-base font-bold px-3 pt-1 rounded-full absolute right-3 top-3">${slide.date}</span>` : ''}
              </div>
              <div class="flex flex-col flex-1 gap-3 p-5 lg:p-6 text-black">
                ${slide.title ? `<h3 class="text-xl lg:text-2xl font-bold leading-snug text-black">${slide.title}</h3>` : ''}
                ${slide.description ? `<p class="text-base lg:text-lg text-black/80 line-clamp-3">${slide.description}</p>` : ''}
                <div class="mt-auto pt-2 flex flex-wrap items-center justify-between gap-3">
                  <button type="button" class="future-event-more text-base font-bold underline underline-offset-4 hover:opacity-70 transition-opacity cursor-pointer">
                    Детальніше
                  </button>
                  ${(slide.buttonLink || slide.buttonText) ? `<a href="${slide.buttonLink || '#'}" target="_blank" rel="noopener noreferrer" class="future-event-action btn-primary-small bg-transparent text-center">${slide.buttonText || 'Зареєструватись'}</a>` : ''}
                </div>
              </div>
            </article>
          </div>
        `).join('');

        wrapper.querySelectorAll('.future-event-card').forEach((card) => {
          card.addEventListener('click', (e) => {
            if (e.target.closest('.future-event-action')) return;
            const idx = Number(card.getAttribute('data-index'));
            const selectedEvent = futureEventDocs[idx];
            if (selectedEvent) openFutureEventModal(selectedEvent);
          });
        });
      }
    } else {
      if (wrapper) {
        wrapper.innerHTML = `
          <div class="swiper-slide w-full flex flex-col items-center justify-center p-8 lg:p-16 bg-[#EAE8E4] rounded-2xl border-2 border-dashed border-gray-400 text-black">
            <svg xmlns="http://www.w3.org/2000/svg" class="h-16 w-16 mx-auto mb-4 opacity-50" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
            <h3 class="text-2xl lg:text-4xl font-ermilov uppercase text-center mb-4">${homepage.futureEvents?.emptyTitle || 'Нові події готуються'}</h3>
            <p class="text-lg lg:text-2xl text-center opacity-70">${homepage.futureEvents?.emptyDescription || 'Згодом ви тут побачите наші майбутні події. Слідкуйте за оновленнями!'}</p>
          </div>
        `;
      }
    }

    const merchItems = await client.fetch(`*[_type == "merchItem"] | order(order asc, _createdAt desc)`);
    if (merchItems && merchItems.length > 0) {
      const wrapper = document.getElementById('merch-wrapper');
      if (wrapper) {
        wrapper.innerHTML = merchItems.map((item, index) => {
          if (item.image) {
            return `
              <div class="swiper-slide relative cursor-pointer merch-slide aspect-4/5 overflow-hidden" data-index="${index}">
                <img loading="lazy" src="${urlFor(item.image).width(1200).height(1500).format('webp').url()}" class="w-full h-full object-cover transition-transform duration-300 hover:scale-105" alt="${item.title || 'merch'}" />
                ${item.title ? `<div class="absolute inset-0 bg-black/20 pointer-events-none"></div><p class="text-xl lg:text-3xl font-bold absolute bottom-2 lg:bottom-7 left-2 lg:left-7 right-2 lg:right-7 drop-shadow-md text-white pointer-events-none">${item.title}</p>` : ''}
              </div>
            `;
          }
          return '';
        }).join('');

        // Add click listeners to open merch modal
        document.querySelectorAll('.merch-slide').forEach(slide => {
          slide.addEventListener('click', () => {
            const idx = slide.getAttribute('data-index');
            openMerchModal(merchItems[idx]);
          });
        });
      }
    }

  } catch (error) {
    console.error('Error fetching event data:', error);
  } finally {
    initSliders();
  }
}

function openFutureEventModal(eventItem) {
  const dialog = document.getElementById('future-event-modal');
  const img = document.getElementById('future-event-modal-image');
  const dateEl = document.getElementById('future-event-modal-date');
  const titleEl = document.getElementById('future-event-modal-title');
  const descEl = document.getElementById('future-event-modal-desc');
  const btnEl = document.getElementById('future-event-modal-btn');

  if (!dialog) return;

  if (img) {
    img.src = eventItem.image ? urlFor(eventItem.image).width(1600).format('webp').url() : '';
    img.alt = eventItem.title || 'Анонс події';
  }

  if (dateEl) {
    if (eventItem.date) {
      dateEl.textContent = eventItem.date;
      dateEl.classList.remove('hidden');
    } else {
      dateEl.textContent = '';
      dateEl.classList.add('hidden');
    }
  }

  if (titleEl) titleEl.textContent = eventItem.title || '';
  if (descEl) descEl.textContent = eventItem.description || '';

  if (btnEl) {
    if (eventItem.buttonLink || eventItem.buttonText) {
      btnEl.href = eventItem.buttonLink || '#';
      btnEl.textContent = eventItem.buttonText || 'Зареєструватись';
      btnEl.classList.remove('hidden');
    } else {
      btnEl.classList.add('hidden');
    }
  }

  if (!dialog.open) {
    dialog.showModal();
  }
}

// Fallback light-dismiss for browsers without native <dialog closedby="any"> (e.g. Safari)
const futureEventDialog = document.getElementById('future-event-modal');
if (futureEventDialog && !('closedBy' in HTMLDialogElement.prototype)) {
  const isOutsideDialog = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  let pressedOutside = false;
  futureEventDialog.addEventListener('pointerdown', (e) => {
    pressedOutside = isOutsideDialog(e, futureEventDialog);
  });
  futureEventDialog.addEventListener('pointerup', (e) => {
    if (pressedOutside && isOutsideDialog(e, futureEventDialog)) {
      futureEventDialog.close();
    }
  });
}

let modalGallerySwiper = null;

function openProjectModal(project) {
  const modal = document.getElementById('project-modal');
  const title = document.getElementById('project-modal-title');
  const desc = document.getElementById('project-modal-desc');
  const galleryWrapper = document.getElementById('project-modal-gallery');

  if (!modal) return;

  title.textContent = project.title || '';
  desc.textContent = project.description || '';

  // Build gallery (main image + gallery images)
  let images = [];
  if (project.image) images.push(project.image);
  if (project.gallery && Array.isArray(project.gallery)) {
    images = images.concat(project.gallery);
  }

  galleryWrapper.innerHTML = images.map(img => `
    <div class="swiper-slide w-full h-full">
      <img loading="lazy" src="${urlFor(img).height(1600).format('webp').url()}" class="w-full h-full object-cover" alt="${project.title || 'Project Image'}">
    </div>
  `).join('');

  // Initialize or update swiper
  if (modalGallerySwiper) {
    modalGallerySwiper.destroy(true, true);
  }

  // Use Swiper global if available
  if (typeof Swiper !== 'undefined') {
    modalGallerySwiper = new Swiper('.modalGallerySlider', {
      loop: images.length > 1,
      pagination: {
        el: '.swiper-pagination',
        clickable: true,
      },
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
      },
    });
  }

  // Show modal
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  // trigger reflow
  void modal.offsetWidth;
  modal.classList.remove('opacity-0');
  modal.classList.add('opacity-100');

  const content = document.getElementById('project-modal-content');
  content.classList.remove('scale-95');
  content.classList.add('scale-100');

  document.body.classList.add('overflow-hidden');
}

let merchGallerySwiper = null;

function openMerchModal(item) {
  const modal = document.getElementById('merch-modal');
  const title = document.getElementById('merch-modal-title');
  const price = document.getElementById('merch-modal-price');
  const desc = document.getElementById('merch-modal-desc');
  const galleryWrapper = document.getElementById('merch-modal-gallery');
  const formId = document.getElementById('merch-form-id');
  const formTitle = document.getElementById('merch-form-title');
  const submitBtn = document.getElementById('merch-submit-btn');

  if (!modal) return;

  title.textContent = item.title || '';
  price.textContent = item.price ? `Благодійний внесок: ${item.price} грн` : '';
  desc.textContent = item.description || '';

  // Build gallery (main image + gallery images)
  let images = [];
  if (item.image) images.push(item.image);
  if (item.gallery && Array.isArray(item.gallery)) {
    images = images.concat(item.gallery);
  }

  if (galleryWrapper) {
    galleryWrapper.innerHTML = images.map(img => `
      <div class="swiper-slide w-full h-full">
        <img loading="lazy" src="${urlFor(img).height(1600).format('webp').url()}" class="w-full h-full object-cover" alt="${item.title || 'Merch'}">
      </div>
    `).join('');
  }

  // Initialize or update swiper
  if (merchGallerySwiper) {
    merchGallerySwiper.destroy(true, true);
  }

  if (typeof Swiper !== 'undefined') {
    merchGallerySwiper = new Swiper('.merchGallerySlider', {
      loop: images.length > 1,
      pagination: {
        el: '.swiper-pagination',
        clickable: true,
      },
      navigation: {
        nextEl: '.swiper-button-next',
        prevEl: '.swiper-button-prev',
      },
    });
  }

  // Reset form states first, then populate hidden item fields so reset() doesn't wipe them
  const form = document.getElementById('merch-form');
  if (form) form.reset();
  if (formId) formId.value = item._id || '';
  if (formTitle) formTitle.value = item.title || 'Мерч без назви';

  const hasValidPrice = typeof item.price === 'number' && item.price > 0;
  if (submitBtn) {
    submitBtn.disabled = !hasValidPrice;
  }
  if (document.getElementById('merch-submit-success')) {
    document.getElementById('merch-submit-success').classList.add('hidden');
    document.getElementById('merch-submit-success').classList.remove('flex');
  }
  if (document.getElementById('merch-submit-error')) {
    document.getElementById('merch-submit-error').classList.add('hidden');
    document.getElementById('merch-submit-error').classList.remove('flex');
  }
  if (document.getElementById('merch-submit-loader')) document.getElementById('merch-submit-loader').classList.add('hidden');
  if (document.getElementById('merch-submit-text')) document.getElementById('merch-submit-text').classList.remove('hidden');

  // Show modal
  modal.classList.remove('hidden');
  modal.classList.add('flex');
  // trigger reflow
  void modal.offsetWidth;
  modal.classList.remove('opacity-0');
  modal.classList.add('opacity-100');

  const content = document.getElementById('merch-modal-content');
  if (content) {
    content.classList.remove('scale-95');
    content.classList.add('scale-100');
  }

  document.body.classList.add('overflow-hidden');
}

function redirectToLiqPayCheckout(checkoutUrl, data, signature) {
  const existingForm = document.getElementById('liqpay-checkout-form');
  if (existingForm) existingForm.remove();

  const form = document.createElement('form');
  form.id = 'liqpay-checkout-form';
  form.method = 'POST';
  form.action = checkoutUrl;
  form.acceptCharset = 'utf-8';
  form.style.display = 'none';

  const dataInput = document.createElement('input');
  dataInput.type = 'hidden';
  dataInput.name = 'data';
  dataInput.value = data;

  const signatureInput = document.createElement('input');
  signatureInput.type = 'hidden';
  signatureInput.name = 'signature';
  signatureInput.value = signature;

  form.appendChild(dataInput);
  form.appendChild(signatureInput);
  document.body.appendChild(form);
  form.submit();
}

// LiqPay checkout form submission logic
const merchForm = document.getElementById('merch-form');
if (merchForm) {
  merchForm.addEventListener('submit', async (e) => {
    e.preventDefault();

    const nameInput = document.getElementById('merch-name');
    const phoneInput = document.getElementById('merch-phone');
    const instagramInput = document.getElementById('merch-instagram');
    const novaPoshtaInput = document.getElementById('merch-nova-poshta');
    const commentInput = document.getElementById('merch-comment');
    const nameError = document.getElementById('merch-name-error');
    const phoneError = document.getElementById('merch-phone-error');
    const instagramError = document.getElementById('merch-instagram-error');
    const novaPoshtaError = document.getElementById('merch-nova-poshta-error');

    // Clear previous errors
    [nameInput, phoneInput, instagramInput, novaPoshtaInput].forEach(el => {
      if (el) el.classList.remove('border-red-500', 'ring-red-500');
    });
    if (nameError) nameError.classList.add('hidden');
    if (phoneError) phoneError.classList.add('hidden');
    if (instagramError) instagramError.classList.add('hidden');
    if (novaPoshtaError) novaPoshtaError.classList.add('hidden');

    const itemId = document.getElementById('merch-form-id')?.value?.trim() || '';
    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const instagram = instagramInput.value.trim();
    const novaPoshta = novaPoshtaInput.value.trim();
    const comment = commentInput.value.trim();

    // Validation
    let hasError = false;
    if (!itemId) {
      hasError = true;
    }

    if (!name) {
      nameInput.classList.add('border-red-500', 'ring-red-500');
      if (nameError) nameError.classList.remove('hidden');
      hasError = true;
    }

    const phoneRegex = /^[+]?[(]?[0-9]{3}[)]?[-\s.]?[0-9]{3}[-\s.]?[0-9]{4,6}$/;
    if (!phone || !phoneRegex.test(phone.replace(/\s+/g, ''))) {
      phoneInput.classList.add('border-red-500', 'ring-red-500');
      if (phoneError) phoneError.classList.remove('hidden');
      hasError = true;
    }

    const instagramRegex = /^@?[a-zA-Z0-9._]{1,30}$/;
    if (!instagram || !instagramRegex.test(instagram)) {
      instagramInput.classList.add('border-red-500', 'ring-red-500');
      if (instagramError) instagramError.classList.remove('hidden');
      hasError = true;
    }

    if (!novaPoshta) {
      novaPoshtaInput.classList.add('border-red-500', 'ring-red-500');
      if (novaPoshtaError) novaPoshtaError.classList.remove('hidden');
      hasError = true;
    }

    if (hasError) return;

    const submitBtn = document.getElementById('merch-submit-btn');
    const submitText = document.getElementById('merch-submit-text');
    const submitLoader = document.getElementById('merch-submit-loader');
    const errorMsg = document.getElementById('merch-submit-error');

    if (submitBtn) submitBtn.disabled = true;
    submitText.classList.add('hidden');
    submitLoader.classList.remove('hidden');
    errorMsg.classList.add('hidden');
    errorMsg.classList.remove('flex');

    let isRedirecting = false;
    try {
      const response = await fetch('/.netlify/functions/create-payment', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          itemId,
          name,
          phone,
          instagram,
          novaPoshta,
          comment,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        if (result.checkoutUrl && result.data && result.signature) {
          isRedirecting = true;
          redirectToLiqPayCheckout(result.checkoutUrl, result.data, result.signature);
          return;
        }
      }

      errorMsg.classList.remove('hidden');
      errorMsg.classList.add('flex');
      console.error('Create payment error:', await response.text());
    } catch (err) {
      errorMsg.classList.remove('hidden');
      errorMsg.classList.add('flex');
      console.error('Fetch error:', err);
    } finally {
      if (!isRedirecting) {
        if (submitBtn) submitBtn.disabled = false;
        submitText.classList.remove('hidden');
        submitLoader.classList.add('hidden');
      }
    }
  });
}

// Reset stuck spinner/disabled button when returning via browser Back button (bfcache)
window.addEventListener('pageshow', () => {
  const existingForm = document.getElementById('liqpay-checkout-form');
  if (existingForm) existingForm.remove();

  const submitBtn = document.getElementById('merch-submit-btn');
  const submitText = document.getElementById('merch-submit-text');
  const submitLoader = document.getElementById('merch-submit-loader');
  const formId = document.getElementById('merch-form-id');

  if (submitLoader) submitLoader.classList.add('hidden');
  if (submitText) submitText.classList.remove('hidden');
  if (submitBtn && formId?.value) {
    submitBtn.disabled = false;
  }
});

// Handle return from LiqPay checkout (?payment=success&order=BT-...)
(function handlePaymentReturn() {
  const params = new URLSearchParams(window.location.search);
  if (params.get('payment') !== 'success') return;

  const orderId = params.get('order');
  const dialog = document.getElementById('payment-success-modal');
  const orderWrap = document.getElementById('payment-success-order-wrap');
  const orderIdEl = document.getElementById('payment-success-order-id');

  if (orderId && orderWrap && orderIdEl) {
    orderIdEl.textContent = orderId;
    orderWrap.classList.remove('hidden');
  }

  if (dialog && !dialog.open) {
    dialog.showModal();
  }

  // Clean URL parameters so page refresh does not re-trigger the modal
  const cleanUrl = window.location.pathname + window.location.hash;
  window.history.replaceState({}, '', cleanUrl);
})();

// Fallback light-dismiss for browsers without native <dialog closedby="any"> (e.g. Safari)
if (!('closedBy' in HTMLDialogElement.prototype)) {
  const isOutsideDialog = (e, dialog) => {
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };
  for (const dialog of document.querySelectorAll('dialog[closedby="any"]')) {
    let pressedOutside = false;
    dialog.addEventListener('pointerdown', (e) => {
      pressedOutside = isOutsideDialog(e, dialog);
    });
    dialog.addEventListener('pointerup', (e) => {
      if (pressedOutside && isOutsideDialog(e, dialog)) {
        dialog.close();
      }
    });
  }
}

// Setup close modal listeners
const modal = document.getElementById('project-modal');
const closeBtn = document.getElementById('project-modal-close');
const merchModalObj = document.getElementById('merch-modal');
const merchCloseBtn = document.getElementById('merch-modal-close');

const closeModal = () => {
  if (!modal) return;
  modal.classList.remove('opacity-100');
  modal.classList.add('opacity-0');
  const content = document.getElementById('project-modal-content');
  if (content) {
    content.classList.remove('scale-100');
    content.classList.add('scale-95');
  }

  setTimeout(() => {
    modal.classList.add('hidden');
    modal.classList.remove('flex');
    if (!merchModalObj || merchModalObj.classList.contains('hidden')) {
      document.body.classList.remove('overflow-hidden');
    }
  }, 300);
};

const closeMerchModal = () => {
  if (!merchModalObj) return;
  merchModalObj.classList.remove('opacity-100');
  merchModalObj.classList.add('opacity-0');
  const content = document.getElementById('merch-modal-content');
  if (content) {
    content.classList.remove('scale-100');
    content.classList.add('scale-95');
  }

  setTimeout(() => {
    merchModalObj.classList.add('hidden');
    merchModalObj.classList.remove('flex');
    if (!modal || modal.classList.contains('hidden')) {
      document.body.classList.remove('overflow-hidden');
    }
  }, 300);
};

if (closeBtn) closeBtn.addEventListener('click', closeModal);
if (modal) {
  modal.addEventListener('click', (e) => {
    if (e.target === modal) closeModal();
  });
}

if (merchCloseBtn) merchCloseBtn.addEventListener('click', closeMerchModal);
if (merchModalObj) {
  merchModalObj.addEventListener('click', (e) => {
    if (e.target === merchModalObj) closeMerchModal();
  });
}

function initSliders() {
  const swiper = new Swiper('.eventsSlider', {
    slidesPerView: 'auto',
    spaceBetween: 16,
    freeMode: true,
    grabCursor: true,
    mousewheel: {
      forceToAxis: true,
    },
  });

  document.querySelectorAll('.projectsSlider').forEach(sliderElement => {
    const wrapper = sliderElement.parentElement;
    const slideCount = sliderElement.querySelectorAll('.swiper-slide').length;

    new Swiper(sliderElement, {
      // Swiper вимагає, щоб кількість слайдів була більшою за slidesPerView (у нас 3 на десктопі)
      loop: slideCount > 3,
      navigation: {
        nextEl: wrapper.querySelector('.projects-next'),
        prevEl: wrapper.querySelector('.projects-prev'),
      },
      breakpoints: {
        320: { slidesPerView: 1.1, spaceBetween: 16 },
        767: { slidesPerView: 2, spaceBetween: 24 },
        1280: { slidesPerView: 3, spaceBetween: 24 }
      }
    });
  });

  const actualEventsSwiper = new Swiper('.actualEventsSlider', {
    slidesPerView: 'auto',
    spaceBetween: 40,
    grabCursor: true,
    freeMode: true,
    mousewheel: {
      forceToAxis: true,
    },
  });
}

// Leaflet Map Logic (Removed in favor of ArcGIS StoryMap iframe)
function initMapMarkers() {
  // Map is now loaded via iframe, so no JS initialization is needed
}

fetchSanityData();

// Мобільне меню
const mobileMenuBtn = document.getElementById('mobile-menu-btn');
const mobileMenu = document.getElementById('mobile-menu');
const mobileLinks = document.querySelectorAll('.mobile-link');
let isMenuOpen = false;

function toggleMenu() {
  isMenuOpen = !isMenuOpen;

  if (isMenuOpen) {
    mobileMenu.classList.remove('translate-x-full');
    mobileMenuBtn.children[0].style.transform = 'translateY(10px) rotate(45deg)';
    mobileMenuBtn.children[1].style.opacity = '0';
    mobileMenuBtn.children[2].style.transform = 'translateY(-10px) rotate(-45deg)';
    document.body.style.overflow = 'hidden';
  } else {
    mobileMenu.classList.add('translate-x-full');
    mobileMenuBtn.children[0].style.transform = 'translateY(0) rotate(0)';
    mobileMenuBtn.children[1].style.opacity = '1';
    mobileMenuBtn.children[2].style.transform = 'translateY(0) rotate(0)';
    document.body.style.overflow = 'auto';
  }
}

if(mobileMenuBtn) {
  mobileMenuBtn.addEventListener('click', toggleMenu);
}

mobileLinks.forEach(link => {
  link.addEventListener('click', () => {
    if (isMenuOpen) toggleMenu();
  });
});
