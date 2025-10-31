const wishlist_api = 'https://ashluxe.ashcorp-api.com/api';

class WishlistManager {
  constructor() {
    // this.wishlistCollectionId = this.getWishlistCollectionIdFromUrl();
    this.wishlistCollectionId = window?.pageData?.wishlist_id || null;
    this.wishlistCollectionCode = window?.pageData?.wishlist_share_code || null;
    this.wishlistPage = window?.pageData?.wishlist_page || false;

    this.customerId = window.customerId || null;
    this.customerEmail = window.customerEmail || null;
    this.customerFirstName = window.customerFirstName || null;
    this.customerLastName = window.customerLastName || null;

    this.wishlistCollectionItemPrivateHeader = document.getElementById('wishlist__private-header');
    this.wishlistDashboardHeader = document.getElementById('wishlist__dashboard-header');
    this.wishlistCollectionItemPublicHeader = document.getElementById('wishlist__public-header');
    this.wishlistContainer = document.getElementById('wp-collection');
    this.wishlistCollectionItemContainer = document.getElementById('wi-collection-items');
    this.loadingState = document.getElementById('loading-state');
    this.emptyState = document.getElementById('empty-state');
    this.wishlistModal = document.getElementById('wishlist__modal');

    this.wishlist = [];
    this.wishlistCollection = [];
    this.shopifyProducts = [];

    // Bind methods
    this.init = this.init.bind(this);
    this.loadWishlist = this.loadWishlist.bind(this);
    this.loadWishlistCollection = this.loadWishlistCollection.bind(this);
    this.renderItemsInWishlistPrivateHeader = this.renderItemsInWishlistPrivateHeader.bind(this);
    this.renderItemsInWishlistPublicHeader = this.renderItemsInWishlistPublicHeader.bind(this);
    this.renderWishlistDashboardHeader = this.renderWishlistDashboardHeader.bind(this);
    this.renderAllWishlistCollection = this.renderWishlist.bind(this);
    this.renderItemsInWishlistCollection = this.renderItemsInWishlistCollection.bind(this);
    this.removeFromWishlist = this.removeFromWishlist.bind(this);
    this.addToCart = this.addToCart.bind(this);

    this.createWishlist = this.createWishlist.bind(this);
    this.updateWishlist = this.updateWishlist.bind(this);
    this.renderWishlistCreateModal = this.renderWishlistCreateModal.bind(this);
    this.renderWishlistSignUpModal = this.renderWishlistSignUpModal.bind(this);
    this.handleAddToWishlist = this.handleAddToWishlist.bind(this);
    this.handleAddProduct = this.handleAddProduct.bind(this);
    this.handleDeleteProduct = this.handleDeleteProduct.bind(this);
    this.handleFetchShopifyProducts = this.handleFetchShopifyProducts.bind(this);
    this.addItemToWishlistListener = this.addItemToWishlistListener.bind(this);
    this.updateProductVariant = this.updateProductVariant.bind(this);
    
    console.log('WISHLIST PAGE - ', this.wishlistPage)
    console.log("WISHLIST ID:", this.wishlistCollectionId);
    console.log("WISHLIST CODE:", this.wishlistCollectionCode);
    console.log("CUSTOMER ID:", this.customerId);
  }

  async init() {
    // console.log('INIT WISHLIST PAGE');
    // this.showLoading();
    if (true) {
      if (this.customerId) {
        if (this.wishlistCollectionId || this.wishlistCollectionCode) {
          await this.loadWishlistCollection();
          this.renderItemsInWishlistCollection();
        } else {
          await this.loadWishlist();
          this.renderWishlist();
        }
      }
      else {
        if (this.wishlistCollectionCode) {
          await this.loadWishlistCollection();
          this.renderItemsInWishlistCollection();
        }
      }
    } else {
      if (this.customerId) {
        await this.loadWishlist();
      } else {
        // this.renderWishlistSignUpModal();
      }
    }
    this.attachEventListeners();
    // this.hideLoading();
  }

  getWishlistCollectionIdFromUrl() {
    const match = window.location.pathname.match(/\/wishlist\/(\d+)$/);
    return match ? match[1] : null;
  }


  showLoading() {
    this.loadingState.style.display = 'block';
    this.wishlistContainer.style.display = 'none';
  }

  hideLoading() {
    this.loadingState.style.display = 'none';
    this.wishlistContainer.style.display = 'block';
  }

  async loadWishlist() {
    try {
      const response = await fetch(`${wishlist_api}/wishlist/${customerId}`, {
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        // throw new Error(`Failed to load wishlist: ${response.statusText}`);
        this.wishlist = {
          id: this.customerId,
          first_name: this.customerFirstName,
          last_name: this.customerLastName,
          image: null,
          created_at: null,
          updated_at: null,
          collections: []
        };
        return;
      }
      const data = await response.json();

      // Save wishlist to the instance
      this.wishlist = data?.wishlist || [];

      // Mark for if product has already been added to wishlist
      if (!this.wishlistPage) {
        if (this.wishlist?.collections.length >= 1) {
            const saveBtnContainer = document.querySelector('button.wishlist-button');
            const saveBtn = document.querySelector('div.wishlist-button');
            const saveText = document.querySelector('.remove-text');
            for (const c of this.wishlist?.collections) {
              for (const p of c.products || []) {
                if (p.product_id === saveBtnContainer?.dataset?.productId) {
                  saveBtn.classList.add('is-active');
                  saveText.textContent = `${c.title}`;
                break;
                }
              }
            }
        }
      }

      console.log('WISHLIST DATA:', data);
    } catch (error) {
      console.error('Error loading wishlist:', error);
      this.showError('Failed to load your wishlist. Please try again later.');
    }
  }

  async loadWishlistCollection() {
    let whichIdUrl = `${wishlist_api}/collection/${this.wishlistCollectionId}`;
    if (this.wishlistCollectionCode) {
      whichIdUrl = `${wishlist_api}/share/${this.wishlistCollectionCode}`
    }

    const collectionId = this.wishlistCollectionId;

    try {
      const response = await fetch(`${whichIdUrl}`, {
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.ok) {
        throw new Error(`Failed to load wishlist: ${response.statusText}`);
      }
      const data = await response.json();

      // Save wishlist to the instance
      this.wishlistCollection = data?.collection || [];

      console.log('WISHLIST before:', this.wishlist);
      if (this.wishlistCollectionCode) {
        this.wishlist = data?.wishlist;
      }
      console.log('WISHLIST COLLECTION DATA:', data);
      console.log('WISHLIST after:', this.wishlist);

      // Fetch product details from Shopify
      // const productPromises = this.wishlistCollection.products.map(async (item) => {
      //   try {
      //     const res = await fetch(`/products/${item.product_handle}.js`);
      //     if (!res.ok) throw new Error(`Failed to fetch product: ${item.product_handle}`);
      //     const product = await res.json();
      //     return { ...product };
      //   } catch (err) {
      //     console.error(`Error fetching ${item.product_handle}:`, err);
      //     return null;
      //   }
      // });
      // Storefront API endpoint and token
      const endpoint = 'https://ashluxe.myshopify.com/api/2025-10/graphql.json';
      const STOREFRONT_ACCESS = 'a050087f7368a304b0d84928ae1a3010';

      // Fetch product details via GraphQL
      const productPromises = this.wishlistCollection.products.map(async (item) => {
        try {
          const { product_handle, variant_id } = item;

          const query = (handle) => `
          {
            product(handle: "${handle}") {
              id
              title
              handle
              descriptionHtml
              featuredImage {
                url
                altText
              }
              variants(first: 100) {
                edges {
                  node {
                    id
                    title
                    price {
                      amount
                      currencyCode
                    }
                    availableForSale
                    selectedOptions {
                      name
                      value
                    }
                  }
                }
              }
            }
          }
          `;
          
          const res = await fetch(endpoint, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-Shopify-Storefront-Access-Token': STOREFRONT_ACCESS,
            },
            body: JSON.stringify({ query: query(product_handle) }),
          });

          if (!res.ok) throw new Error(`GraphQL error: ${res.status}`);
          const json = await res.json();

          if (json.errors || !json.data?.product) {
            console.warn(`Product not found: ${item.product_handle}`, json.errors);
            return null;
          }

          const node = json.data.product;

          // Helper to extract numeric ID
          function parseShopifyId(gid) {
            return gid ? (parseInt(gid.split('/').pop()) || gid.split('/').pop()) : null;
          }

          return {
            id: parseShopifyId(node.id),
            gid: node.id,
            title: node.title,
            handle: node.handle,
            description: node.descriptionHtml,
            featured_image: node.featuredImage ? node.featuredImage.url : null,
            variant_id,
            variants: node.variants.edges.map(({ node: v }) => ({
              id: parseShopifyId(v.id),
              title: v.title,
              price: v.price.amount,
              currency: v.price.currencyCode,
              available: v.availableForSale,
              options: v.selectedOptions,
            })),
          };
        } catch (err) {
          console.error(`Error fetching ${item.product_handle}:`, err);
          return null;
        }
      });

      const productsWithData = (await Promise.all(productPromises)).filter(Boolean);
      this.wishlistCollection.products = productsWithData;

      // Now render it
      this.renderItemsInWishlistCollection();
    } catch (error) {
      console.error('Error loading wishlist:', error);
      this.showError('Failed to load your wishlist. Please try again later.');
    }
  }

  async fetchProductDetails(handle) {
    try {
      const response = await fetch(`/products/${handle}.json`);
      if (!response.ok) throw new Error('Failed to fetch product');
      const p = await response.json();
      if (p.product) {
        return p.product;
      }
      return null;
    } catch (error) {
      console.error(`Error fetching product ${handle}:`, error);
      return null;
    }
  }

  async removeFromWishlist(productId) {
    const lineItemContainer = document.querySelector(`.wishlist-item-${productId}`);

    // Add loading state
    lineItemContainer.style.transition = 'opacity 0.3s ease';
    lineItemContainer.style.opacity = '0';

    setTimeout(() => {
      lineItemContainer.remove();
    }, 300);

    try {
      const response = await fetch(wishlist_api, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          product_id: productId,
          user_id: window.customer.id,
        }),
      });

      if (!response.ok) throw new Error('Failed to remove item');

      // Remove item from local array and re-render
      // this.wishlist = this.wishlist.filter((item) => item.id !== productId);
      // this.renderAllWishlistCollection();
    } catch (error) {
      console.error('Error removing item:', error);
      this.showError('Failed to remove item. Please try again.');
    }
  }

  async addToCart(productId, variantId, quantity = 1) {
    try {
      const response = await fetch('/cart/add.js', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          items: [
            {
              id: variantId,
              quantity: quantity,
            },
          ],
        }),
      });

      if (!response.ok) throw new Error('Failed to add to cart');

      this.showSuccess('Item added to cart!');
      // this.removeFromWishlist(productId);

      fetch('/cart.js')
        .then((res) => res.json())
        .then((cart) => {
          const cartCount = document.querySelector('.cart-count');
          if (cartCount) {
            cartCount.textContent = cart.item_count;
          }
        });
    } catch (error) {
      console.error('Error adding to cart:', error);
      this.showError('Failed to add item to cart. Please try again.');
    }
  }

  async buyNow(variantId, quantity = 1) {
    try {
      await this.addToCart(null, variantId, quantity);
      window.location.href = '/checkout';
    } catch (error) {
      console.error('Error processing buy now:', error);
      this.showError('Failed to process purchase. Please try again.');
    }
  }

  itemCardTemplate(item, publicView=true, addView=false) {
    // --- Convert HTML description to plain text ---
    const tempEl = document.createElement('div');
    tempEl.innerHTML = item.description || '';
    const plainText = (tempEl.textContent || tempEl.innerText || '').trim();
    const price = item.variants[0]?.price

    // --- Truncate to max 8 words ---
    const words = plainText.split(/\s+/);
    const truncatedText =
      words.length > 8 ? words.slice(0, 8).join(' ') + '…' : plainText;
    const noVariantAvailable = !(Array.isArray(item.variants) && item.variants.length > 0 && item.variants.some(v => v.available));
    const firstAvailableVariant = item.variants?.find(v => v.available);

    const isSold = noVariantAvailable;
    const badgeHTML = this.wishlistCollectionCode ? item.gifted
      ? `<span class="wi-badge ${isSold ? 'wi-badge--sold' : ''}">${item.gifted} Gifted</span>`
      : '' : '';
      

    return `
      <article class="wi-card wishlist-item wishlist-item-${item.product_id || ''}">
        <a class="wi-media wi-aspect-long ${isSold ? 'wi-muted' : ''}" href="${item.url}" aria-label="${item.title || ''}">
          ${badgeHTML}
          ${item.featured_image ? `<img loading="lazy" src="${item.featured_image}" alt="${item.title || ''}">` : null}

          ${!publicView && !addView ? 
            `<button class="wishlist-delete-btn" data-product-id=${item.id}>
              <img
                src="${window.trashIconUrl}"
                width="16"
                height="16"
            </button>` : null}

          ${!noVariantAvailable && !addView && !publicView ? 
            `<button 
              class="wishlist-gift-btn" 
              data-product-id=${item.id}
              data-product-variant-id=${item.variant_id}
              data-product-available=${item.variants?.[0]?.available || false}
            >Gift item</button>` : null}
          
          ${!noVariantAvailable && item.variants && (addView || !publicView) ? 
          `<div class="wishlist-variant-options">
            ${item.variants
            .filter(variant => variant?.options?.find(opt => opt.name.toLowerCase() === 'size'))
            .map((variant, id) => {
              const sizeValue =
                variant.options.find(opt => opt.name.toLowerCase() === 'size')
                  ?.value.toUpperCase() || '';
              const whichVariant = !addView ? item.variant_id : firstAvailableVariant?.id
              const checkedAttr =
                variant.id === whichVariant ? 'checked' : '';
              
                return`
                <label 
                class="
                  wishlist-variant-label 
                  ${!variant.available ? 'wishlist-muted' : ''}
                for="${variant?.id}"
                >
                ${sizeValue}
                <input type="radio"
                  ${!variant.available ? 'disabled' : ''}
                  class="wishlist-variant ${addView ? 'add-variant' : 'saved-variant'}"
                  id="${variant?.id}"
                  name="${item.id || ''}" 
                  ${checkedAttr}
                  value="${variant.options.find(opt => opt.name.toLowerCase() === 'size')?.value.toUpperCase() || ''}"
                />
                </label>
              `}).join('')}
          </div>` : null
          }

          ${addView ? 
            `<button 
              id=${item.id}
              class="wishlist-product-btn"
              data-product-handle=${item.handle}
              data-product-id=${item.id}
              data-product-image=${item.featured_image}
              data-product-variant-id=${firstAvailableVariant?.id}
            >
              Add item
            </button>` : null
          }
        </a>

        <h3 class="wi-name">${item.title || ''}</h3>
        <div class="wi-brand">${truncatedText || ''}</div>

        <div class="wi-price">
          <span class="wi-now">${price && this.formatMoney(price)}</span>
        </div>
      </article>
    `;
  }

  cardTemplate(list) {
    const isPrivate = !list.public;
    const multi = (list.products||[]).length >= 2;

    console.log('THE CART TEMP - ', !list.public, multi);
    // build media markup (either 2x2 grid or single image)
    let media = '';
    if(multi){
      const products = list.products.slice(0,3);
      media = `
        <div class="wishlist-media">
          ${isPrivate ? `<span class="wishlist-priv">Private</span>` : ``}
          <a class="wp-link-cover" href="/pages/wishlist/${list.id}" aria-label="${list.title}">
            <div class="wishlist-media-inner ${products.length === 3 && 'wishlist-media-multi-3'}">
              ${products.map(p=>`<img loading="lazy" src="${p.image_url}" alt="">`).join('')}
            </div>
          </a>
        </div>`;
    } else {
      const src = (list.products && list.products[0]?.image_url) || window.collectionDemoImg;
      media = `
        <div class="wishlist-media single">
          ${isPrivate ? `<span class="wishlist-priv">Private</span>` : ``}
          <a class="wp-link-cover" href="/pages/wishlist/${list.id}" aria-label="${list.title}"></a>
          ${src ? `<img loading="lazy" src="${src}" alt="">` : ``}
        </div>`;
    }

    return `
      <article class="wp-card">
        ${media}
        <h3 class="wishlist-card-title">${list.title||''}</h3>
        <div class="wishlist-card-meta">
          <span class="meta-item">${(list.no_of_items||0)} items</span>
          <span class="date-item">${list.age||''}</span>
        </div>
      </article>
    `;
  }

  itemCardTemplateEmpty(publicView=true) {
    return `
      <div class="wishlist-empty">
        <img
          src="${window.giftIconUrl}" 
          alt="Wishlist empty" 
          width="160" 
          height="160"
        >
        <h2>${publicView ? 'This' : 'Your'} Wishlist is Empty</h2>
        ${publicView ? '<p>Ask the owner to add items to the wishlist' : '<p>Add items from the Ashluxe store to your Wishlist.</p>'}
        ${publicView ? '' : '<button class="wishlist-add-btn">Add Items</button>'}
      </div>
    `
  }

  renderItemsInWishlistPrivateHeader(collection) {
    const html = `
      <h1 class="wishlist-title">${collection.title}</h1>

      <div class="wishlist-info">
        <p class="wishlist-badge">${collection.public ? 'Public' : 'Private'}</p>
        <p class="wishlist-meta">${collection.products?.length || 0} items</p>
        <span class="wishlist-meta">•</span>
        <p class="wishlist-meta">${collection.no_of_views || 0} views</p>
      </div>

      <div class="wishlist-cta">
        <button class="wishlist-share-btn">Share Wishlist</button>
        <button class="wishlist-edit-btn">Edit</button>
        <button class="wishlist-add-btn">Add Items</button>
      </div>
    `;
    
    if (this.wishlistCollectionItemPrivateHeader) this.wishlistCollectionItemPrivateHeader.innerHTML = html;
  }

  renderItemsInWishlistPublicHeader(wishlist, collection) {
    const html = `
      <div class="wishlist-bio">
        <div class="wishlist-avatar">
          <img 
            src="https://images.unsplash.com/photo-1541099649105-f69ad21f3246?q=80&w=800&auto=format&fit=crop" 
            alt="${wishlist?.first_name} profile image" 
            width="84" 
            height="84"
          >
        </div>
        <p class="wishlist-owner">${wishlist?.first_name} ${wishlist?.last_name}</p>
        <p class="wishlist-note">${collection?.wishlist_note}</p>
        <div class="wishlist-address">
          <img src="${window.packageIconUrl}" />
          <p>12, Osolo Way, Ikeja, Lagos | 100217</p>
          <button class="wishlist-copy-btn">Copy Address</button>
        </div>
      </div>

      <div class="wishlist-info">
        <h1>Welcome to ${wishlist?.first_name}'s wishlist</h1>
        <h2 class="wishlist-title">${collection?.title}</h2>
      </div>
    `;
    
    if (this.wishlistCollectionItemPublicHeader) this.wishlistCollectionItemPublicHeader.innerHTML = html;
  }

  renderWishlistDashboardHeader(wishlist) {
    const html = `
      <h1 class="wishlist-title">Your Wishlist</h1>

      <div class="wishlist-bio">
        <img 
          src="${window.collectionDemoImg}" 
          alt="Wishlist Owner Avatar" 
          width="38" 
          height="38"
        >
        <p>${wishlist.first_name} ${wishlist.last_name}</p>
        <button>Edit profile</button>
      </div>

      <div class="wishlist-cta">
        <button class="wishlist-create-btn">Create Wishlist</button>
      </div>
    `;
    
    if (this.wishlistDashboardHeader) this.wishlistDashboardHeader.innerHTML = html;
  }

  // Renders all wishlist collections
  renderWishlist() {
    const items = Array.isArray(this.wishlist.collections) ? this.wishlist.collections : [];

    console.log('the item - ', items)
    
    // if (!items.length) {
    //   if (this.emptyState) this.emptyState.style.display = 'block';
    //   if (this.wishlistContainer) {
    //     this.wishlistContainer.innerHTML = this.itemCardTemplateEmpty('dashboard');
    //     return;
    //   }
    // }

    // this.emptyState.style.display = 'none';

    let html = items.map(item => this.cardTemplate(item)).join('');
    html += `
      <article class="wp-card">
      
        <div class="wishlist-media">
          <a class="wp-link-cover" href="/">
            <div class="wishlist-media-inner">
              <img loading="lazy" src="${ window.collectionDemoImg}" alt="">
            </div>
          </a>
        </div>

        <h3 class="wishlist-card-title">Let your friends gift you</h3>
        <div class="wishlist-card-meta">
          <span class="date-item">Share with friends</span>
        </div>
        <button 
          style="border: none; 
          text-align: left; 
          font-size: 12px; 
          font-weight: 500;
          color: #070707; 
          padding-left: 0;
          class="wishlist-create-btn"
        >Create wishlist</button>
      </article>
    `;

    this.renderWishlistDashboardHeader(this.wishlist);
    this.wishlistContainer.innerHTML = html;
    this.attachEventListeners();
  }

  // Renders the products inside a single wishlist collection
  renderItemsInWishlistCollection() {
    this.renderItemsInWishlistPublicHeader(this.wishlist, this.wishlistCollection);
    this.renderItemsInWishlistPrivateHeader(this.wishlistCollection);

    const productItems = Array.isArray(this.wishlistCollection.products) ? this.wishlistCollection.products : [];

    const publicView = this.wishlistCollectionCode ? true : false;

    if (!productItems.length) {
      if (this.emptyState) this.emptyState.style.display = 'block';
      if (this.wishlistCollectionItemContainer) {
        this.wishlistCollectionItemContainer.innerHTML = this.itemCardTemplateEmpty(publicView);
        return;
      }
    }

    if (this.emptyState) this.emptyState.style.display = 'none';

    const html = productItems.map(item => this.itemCardTemplate(item, publicView)).join('');
    if (this.wishlistCollectionItemContainer) this.wishlistCollectionItemContainer.innerHTML = html;

    // Reuse any button/quantity listeners you already wire up
    if (typeof this.attachEventListeners === 'function') {
      this.attachEventListeners();
    }
  }

  formatMoney(cents) {
    // return this + parseFloat((cents / 100).toFixed(2)).toLocaleString();
  }

  renderVariantOptions(product) {
    if (!product.variants || product.variants.length === 0) return '';

    return `
      <div class="variant-option">
        <select class="variant-select">
          ${product.variants.map((option) => `<option value="${option.id}">${option.title}</option>`).join('')}
        </select>
      </div>
    `;
  }

  handleAddToWishlist(e) {
    e.preventDefault();

    const btn = e.currentTarget;

    const productData = {
      productId: btn.dataset.productId,
      productHandle: btn.dataset.productHandle,
      productImage: btn.dataset.productImage,
      productVariantId: btn.dataset.productVariantId
    }

    console.log('Wishlist button clicked - Customer ID:', productData);

    // If product already in wishlist
    if (btn.querySelector(':scope > .wishlist-button.is-active')) {
      return;
    }

    if (this.customerId) {
      this.renderAddToWishlistModal(productData);
    } else {
      this.renderWishlistSignUpModal();
    }
  }

  productCardTemplate() {
    return `
      <div class="wishlist__modals-products-content">
        <div class="wishlist-header">
          <label for="wishlist-search-btn" class="wishlist-search">
            <img
              src="${window.searchIconUrl}"
              width="20"
              height="20"
            />
            <input id="wishlist-search-btn" class="wishlist-search-btn" placeholder="Ashluxe Summer Capsule" />
          </label>
        </div>

        <div class="wi-grid">
        </div>
      </div>
    `;
  }

  async handleFetchShopifyProducts() {
    const wishlistSearch = document.querySelector('.wishlist-search-btn');
    const searchTerm = wishlistSearch?.value || null;
    console.log('THE SEARCH TERM - ', searchTerm, wishlistSearch?.value)

    if (this.wishlistModal) {
      if (!this.wishlistModal.classList.contains('active')) {
        this.wishlistModal.classList.add('active');
        this.wishlistModal.innerHTML = this.productCardTemplate();
        this.attachEventListeners();
      }
      
    }

    const STOREFRONT_ACCESS = 'a050087f7368a304b0d84928ae1a3010';
    const endpoint = 'https://ashluxe.myshopify.com/api/2025-10/graphql.json';
    let allProducts = [];
    let hasNextPage = true;
    let cursor = null;

    try {
      while (hasNextPage) {
        // 👇 Add query filter if searchTerm exists
        const searchQuery = searchTerm
          ? `, query: "title:*${searchTerm}*"`
          : '';

        const query = `
          {
            products(first: 50${cursor ? `, after: "${cursor}"` : ''}${searchQuery}) {
              edges {
                cursor
                node {
                  id
                  title
                  handle
                  descriptionHtml
                  featuredImage {
                    url
                    altText
                  }
                  priceRange {
                    minVariantPrice {
                      amount
                      currencyCode
                    }
                    maxVariantPrice {
                      amount
                      currencyCode
                    }
                  }
                  variants(first: 100) {
                    edges {
                      node {
                        id
                        title
                        price {
                          amount
                          currencyCode
                        }
                        availableForSale
                        selectedOptions {
                          name
                          value
                        }
                      }
                    }
                  }
                }
              }
              pageInfo {
                hasNextPage
                endCursor
              }
            }
        }`;
        
        const res = await fetch(endpoint, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Shopify-Storefront-Access-Token': STOREFRONT_ACCESS,
          },
          body: JSON.stringify({ query }),
        });

        if (!res.ok) throw new Error(`Request failed: ${res.status}`);

        const json = await res.json();

        const productsData = json.data.products;
        const edges = productsData.edges;

        function parseShopifyId(gid) {
          return gid ? (parseInt(gid.split('/').pop()) || gid.split('/').pop()) : null;
        }

        // Map to simplified structure
        const products = edges.map(({ node }) => ({
          id: parseShopifyId(node.id), // numeric product ID
          gid: node.id,               // keep the GID if you still need it
          title: node.title,
          handle: node.handle,
          description: node.descriptionHtml,
          featured_image: node.featuredImage ? node.featuredImage.url : null,
          price: node.priceRange ? node.priceRange.minVariantPrice.amount : null, // ✅ added correct product price
          currency: node.priceRange ? node.priceRange.minVariantPrice.currencyCode : null, // ✅ added currency
          variants: node.variants.edges.map(({ node: v }) => ({
            id: parseShopifyId(v.id), // numeric variant ID
            title: v.title,
            price: v.price.amount,
            currency: v.price.currencyCode,
            available: v.availableForSale,
            options: v.selectedOptions,
          })),
        }));



        allProducts.push(...products);
        hasNextPage = productsData.pageInfo.hasNextPage;
        hasNextPage = false;
        cursor = productsData.pageInfo.endCursor;
      }


      console.log('THE PRODUCTS INDEED - ', allProducts)





      // const res = await fetch(`/products.json?limit=250`);
      // if (!res.ok) throw new Error(`Failed to fetch products:`);
      // const results = await res.json();
      // console.log('THE SHOPIFY PRO - ', results)
      this.shopifyProducts = allProducts;

      this.renderAddItemModal();
    } catch (err) {
      console.error(`Error fetching `, err);
      return null;
    }
  }

  async handleAddProduct(e) {
    const btn = e.currentTarget;
    const productData = {
      productId: btn.dataset.productId,
      productHandle: btn.dataset.productHandle,
      productImage: btn.dataset.productImage,
      productVariantId: btn.dataset.productVariantId,
    }
    
    const selectedCollection = this.wishlistModal.querySelector('input[name="wishlist-select"]:checked');
    const selectedVariant = document.querySelector('input.variant-selector:checked');
    const variantId = selectedVariant ? selectedVariant.dataset.optionValueId : null;

    console.log('THE VARIANT ID - ', variantId)
    
    try {
      const response = await fetch(`${wishlist_api}/collection/${this.wishlistCollectionId || selectedCollection.value}/product`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wishlist_id: this.customerId,
          product_id: productData.productId,
          product_handle: productData.productHandle, 
          image_url: productData.productImage,
          variant_id: productData.productVariantId || variantId, 
          gifted: 0,
          quantity: 1,  
          title: "Polished Stylized Face cap",
          description: "Very fresh, custom and plush",
          price: "150000",
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to add item to wishlist');
      }

      const data = await response.json();
      console.log('Item added successfully:', data);
      this.renderCollectionOrItemCreatedModal('Item has been added to your Wishlist!', data?.product?.image_url);

      const newProduct = this.shopifyProducts.find(p => p.id === parseInt(productData.productId));
      if (this.wishlistPage && newProduct) {
        newProduct.variant_id = parseInt(data?.product?.variant_id);
        this.wishlistCollection.products.push(newProduct);
        console.log('THE NOW NEW PROEUDCT - ', this.wishlistCollection)
        this.renderItemsInWishlistCollection();
      }
      
      // Hide the item

    } catch (error) {
      console.error('Error adding to wishlist:', error);
    }
  }

  async handleDeleteProduct(e) {
    const btn = e.currentTarget;
    const productId = btn.dataset.productId;
    
    try {
      const response = await fetch(`${wishlist_api}/collection/${this.wishlistCollectionId}/product/${productId}`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wishlist_id: this.customerId
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to delete item from wishlist');
      }

      const data = await response.json();
      console.log('Item deleted successfully:', data);
      this.renderCollectionOrItemCreatedModal('Item has been deleted from the Wishlist!', data?.product?.image_url);

      const id = parseInt(productId, 10);
      
      const idx = this.wishlistCollection.products.findIndex(p => p.id === id);
      if (idx > -1) {
        this.wishlistCollection.products.splice(idx, 1);
        this.renderItemsInWishlistCollection();
      }
      
      // Hide the item

    } catch (error) {
      console.error('Error adding to wishlist:', error);
    }
  }

  attachEventListeners() {
    this.wishlistPdpAddBtn = document.querySelectorAll('.wishlist-pdp-add-btn');
    this.wishlistPdpAddBtn.forEach((btn) => {
      btn.addEventListener('click',  this.handleAddProduct);
    });

    this.wishlistAddItemBtn = document.querySelectorAll('.wishlist-add-btn');
    this.wishlistAddItemBtn.forEach((btn) => {
      btn.addEventListener('click',  this.handleFetchShopifyProducts);
    });

    this.wishlistVariants = Array.from(
      document.querySelectorAll('input[type="radio"].wishlist-variant.add-variant')
    ).filter(input => !input.disabled);
    this.wishlistVariants.forEach((input) => {
      input.addEventListener('change', (e) => {
      const target = e.target;
      if (!target.checked) return;
        const name = target.name || target.getAttribute('name') || null;
        const value = target.id || target.getAttribute('id') || null;
        console.log('Radio selected:', { name, value });

        document.getElementById(`${name}`).dataset.productVariantId = value;
      // use name/value as needed (e.g. update UI or call other methods)
      });
    });

    this.wishlistVariants = Array.from(
      document.querySelectorAll('input[type="radio"].wishlist-variant.saved-variant')
    ).filter(input => !input.disabled);
    this.wishlistVariants.forEach((input) => {
      input.addEventListener('change', (e) => {
      const target = e.target;
      if (!target.checked) return;
        const name = target.name || target.getAttribute('name') || null;
        const value = target.id || target.getAttribute('id') || null;
        console.log('Radio selected:', { name, value });

        this.updateProductVariant(name, value);
      // use name/value as needed (e.g. update UI or call other methods)
      });
    });

    this.wishlistSearchItemInputs = document.querySelectorAll('.wishlist-search-btn');
    let searchTimeout;
    this.wishlistSearchItemInputs.forEach((input) => {
      input.addEventListener('input', (e) => {
        clearTimeout(searchTimeout);
        const searchTerm = e.target.value.trim();
        searchTimeout = setTimeout(() => {
          this.handleFetchShopifyProducts(searchTerm);
        }, 500);
      });
    });

    this.wishlistCreateBtns = document.querySelectorAll('.wishlist-create-btn');
    this.wishlistCreateBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
      e.preventDefault();

      if (this.wishlistModal) {
        this.renderWishlistCreateModal();
        this.wishlistModal.classList.add('active');
      }
      });
    });

    this.wishlistCancelBtns = document.querySelectorAll('.wishlist-cancel-btn');
    this.wishlistCancelBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
      e.preventDefault();
        if (this.wishlistModal) {
          this.wishlistModal.classList.remove('active');
        }
      });
    });

    this.wishlistEditBtns = document.querySelectorAll('.wishlist-edit-btn');
    this.wishlistEditBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
      e.preventDefault();

      if (this.wishlistModal) {
        this.renderWishlistEditModal();
        this.wishlistModal.classList.add('active');
      }
      });
    });

    this.wishlistShareBtns = document.querySelectorAll('.wishlist-share-btn');
    this.wishlistShareBtns.forEach(btn => {
      btn.addEventListener('click', (e) => {
      e.preventDefault();

      if (!this.wishlistCollection.public || !this.wishlistCollection.share_id) {
        this.renderCollectionOrItemCreatedModal(
          'Complete your wishlist to enable sharing!', 
          window.collectionDemoImg, 
          true
        );
      } else {
          if (this.wishlistModal) {
            this.renderWishlistShareModal('https://ash-luxury.com/pages/wishlist/share_9856314817Ypz3bKn');
            this.wishlistModal.classList.add('active');
          }
        }
      });
    });

    this.wishlistButtons = document.querySelectorAll('.wishlist-button, .wishlist-button-container');
    this.wishlistButtons.forEach((btn) => {
      btn.addEventListener('click',  this.handleAddToWishlist);
    });

    this.wishlistAddProduct = document.querySelectorAll('.wishlist-product-btn');
    this.wishlistAddProduct.forEach((btn) => {
      btn.addEventListener('click',  this.handleAddProduct);
    });

    this.wishlistAddProduct = document.querySelectorAll('.wishlist-delete-btn');
    this.wishlistAddProduct.forEach((btn) => {
      btn.addEventListener('click',  this.handleDeleteProduct);
    });

    // Edit wishlist script - accordions
    const accordions = document.querySelectorAll('.wishlist__modals-edit-content .accordion');

    accordions.forEach(acc => {
      const header = acc.querySelector('.wishlist__modals-edit-content .accordion-header');
      const content = acc.querySelector('.wishlist__modals-edit-content .accordion-content');
      const radio = acc.querySelector('.wishlist__modals-edit-content input[type="radio"]');

      header.addEventListener('click', () => {
        accordions.forEach(a => {
          a.classList.remove('active');
          a.querySelector('.wishlist__modals-edit-content .accordion-content').classList.remove('open');
          a.querySelector('.wishlist__modals-edit-content input[type="radio"]').checked = false;
        });

        acc.classList.add('active');
        content.classList.add('open');
        radio.checked = true;
      });
    });


    // Remove buttons
    document.querySelectorAll('.remove-button').forEach((button) => {
      button.addEventListener('click', (e) => {
        const productId = button.dataset.productId;
        console.log(productId)
        button.disabled = true;
        this.removeFromWishlist(productId);
      });
    });

    // Add to cart buttons
    document.querySelectorAll('.wishlist-gift-btn').forEach((btn) => {
      btn.addEventListener('click', (e) => {
        const productId = e.target.dataset.productId;
        const variantId = e.target.dataset.productVariantId;
        btn.disabled = true;
        // btn.innerText = 'Added to Cart';
        this.buyNow(variantId);
      });
    });

    // Buy now buttons
    document.querySelectorAll('.buy-now-button').forEach((button) => {
      button.addEventListener('click', (e) => {
        const productId = e.target.dataset.productId;
        const lineItemContainer = e.target.closest('.wishlist-item');
        const quantityInput = lineItemContainer.querySelector(`.quantity-input`);
        const variantId = lineItemContainer.querySelector(`.variant-select`).value;
        const quantity = parseInt(quantityInput.value, 10);
        this.buyNow(variantId, quantity);
      });
    });

    // Quantity
    document.querySelectorAll('.wishlist-items .number-input').forEach((button) => {
      button.addEventListener('click', (e) => {
        const productId = e.target.dataset.productId;
        const lineItemContainer = e.target.closest('.wishlist-item');
        const quantityInput = lineItemContainer.querySelector(`.quantity-input`);
        const variantId = lineItemContainer.querySelector(`.variant-select`).value;
        const quantity = parseInt(quantityInput.value, 10);
        this.buyNow(variantId, quantity);
      });
    });
  }
    
  async updateProductVariant(productId, variantId) {
    console.log('GOT TO VARIANT')
    try {
    const response = await fetch(`${wishlist_api}/collection/${this.wishlistCollectionId}/product/${productId}/variant`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        wishlist_id: this.customerId,
        variant_id: variantId
      }),
    });

    if (!response.ok) {
      const err = await response.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to add item to wishlist');
    }

    const data = await response.json();
    console.log('Item variant updated successfully:', data);
    this.renderCollectionOrItemCreatedModal('Product size has been updated!', data?.product?.image_url);
    } catch (error) {
      console.error('Error adding to wishlist:', error);
    }
  }

  formatMoney(cents) {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(cents / 100);
  }

  showError(message) {
    // Implement your error notification system
    console.error(message);
  }

  showSuccess(message) {
    // Implement your success notification system
    console.log(message);
  }

  renderAddItemModal() {
    console.log('got here - ', Array.isArray(this.shopifyProducts))
    const productItems = Array.isArray(this.shopifyProducts) ? this.shopifyProducts : [];

    // if (!productItems.length) {
    //   if (this.emptyState) this.emptyState.style.display = 'block';
    //   if (this.wishlistCollectionItemContainer) {
    //     this.wishlistCollectionItemContainer.innerHTML = this.itemCardTemplateEmpty(publicView);
    //     return;
    //   }
    // }

    if (this.emptyState) this.emptyState.style.display = 'none';

    console.log('THE PRODUCT ITEMS - ', productItems)
    const wishlistIds = this.wishlistCollection.products.map(p => p.id);


    // const html = productItems
    //   .map(item => this.itemCardTemplate(item, false, true))
    //   .join('');

    const html = productItems
      .filter(item => !wishlistIds.includes(parseInt(item.id))) // ✅ skip items already in wishlist
      .map(item => this.itemCardTemplate(item, false, true))
      .join('');

    this.wishlistModal.querySelector('.wishlist__modals-products-content .wi-grid').innerHTML = html;
    
    // Reuse any button/quantity listeners you already wire up
    if (typeof this.attachEventListeners === 'function') {
      this.attachEventListeners();
    }
  }

  renderWishlistCreateModal() {
    const html = `
      <div class="wishlist__modals-create-content">
      <img 
        src="${window.bannerIconUrl}" 
        alt="Wishlist Icon" 
        width="116"
        height="120"
      />
      <h2>Create Wishlist</h2>
      <p>Create and share your dream list of gifts with friends and loved ones.</p>
      <form id="wishlist-create-form">
        <input 
          type="text" 
          id="collection-title" 
          name="collection-title"
          placeholder="Enter Wishlist Title*"
          required 
        />
        <button type="submit">Create</button>
      </form>
      </div>
    `;

    this.wishlistModal.innerHTML = html;
    this.attachEventListeners();

    // Attach the form submit event AFTER it exists in DOM
    const form = this.wishlistModal.querySelector('#wishlist-create-form');
    if (form) {
      form.addEventListener('submit', (e) => this.createWishlist(e));
    }
  }

  async addItemToWishlistListener(productData) {
    const wishlist_api = 'https://ashluxe.ashcorp-api.com/api';
    const form = document.getElementById('pdp_add_item');
    if (!form) return;
    
    // “Create Wishlist” trigger
    const createTrigger = document.getElementById('wishlist-create-trigger');
    if (createTrigger) {
      createTrigger.addEventListener('click', () => this.renderWishlistCreateModal());
    }
    
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      console.log('HIT THE FORM')

      // ✅ Get selected radio button value
      const selectedWishlistInput = form.querySelector('input[name="wishlist-select"]:checked');
      const collectionId = selectedWishlistInput ? selectedWishlistInput.value : null;

      if (!collectionId) {
        alert('Please select a wishlist first.');
        return;
      }

      try {
        const response = await fetch(`${wishlist_api}/collection/${collectionId}/product`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            wishlist_id: this.customerId,
            product_id: productData.productId,
            product_handle: productData.productHandle,    
            title: "Polished Stylized Face cap",
            description: "Very fresh, custom and plush",
            price: "150000",
            image_url: productData.productImage,
            gifted: 0,
            quantity: 1,
            variant_id: "889900999",
          }),
        });

        if (!response.ok) {
          const err = await response.json().catch(() => ({}));
          throw new Error(err.error || 'Failed to add item to wishlist');
        }

        const data = await response.json();
        console.log('Item added successfully:', data);
        this.renderCollectionOrItemCreatedModal('Item has been added to your Wishlist!');

        const saveBtn = document.querySelector('div.wishlist-button');
        const saveText = document.querySelector('.remove-text');
        saveText.textContent = `${'Saved'}`;
        saveBtn.classList.add('is-active');

      } catch (error) {
        console.error('Error adding to wishlist:', error);
      }
    
    });
  }

  renderAddToWishlistModal(productData) {
    const html = `
      <form id="pdp_add_item" class="wishlist__modals-choose-content">
        <h2>Add to Wishlist</h2>

        ${this.wishlist?.collections.map((list) => `
          <label class="wishlist-choose-item" for="${list.id}">
            <img 
              src="${list?.products?.[0]?.image_url || window.collectionDemoImg}" 
              alt="avatar" 
              width="44"
              height="44"
            />
            <div class="wishlist-item-info">
              <h3>${list.title}</h3>
              <span class="wishlist-quantity">${list.no_of_items || 0} items</span>
              <span class="wishlist-badge">${list.public ? 'Public' : 'Private'}</span>
            </div>
            <input type="radio" id="${list.id}" name="wishlist-select" value="${list.id}"/>
          </label>`).join('')}

        <div class="wishlist-add-content" id="wishlist-create-trigger">
          <img 
            src="${window.plusIconUrl}" 
            alt="create wishlist" 
            width="24"
            height="24"
          />
          <h4>Create Wishlist</h4>
          <p>Start a new wishlist for this item</p>
        </div>

        <div class="wishlist-actions">
          <button type="button" class="wishlist-cancel-btn">Cancel</button>
          <button type="submit" class="wishlist-pdp-add-btn">Add to Wishlist</button>
        </div>
      </form>
    `;

    this.wishlistModal.innerHTML = html;
    this.attachEventListeners();
    this.addItemToWishlistListener(productData);
    this.wishlistModal.classList.add('active');
  }

  renderWishlistSignUpModal() {
    const html = `
      <div class="wishlist__modals-signup-content">
        <p>Almost there! 😉</p>
        <h2>Sign up to add items to your Wishlist.</h2>
        <img 
          src="${window.bannerIconUrl}" 
          class="wishlist-signup-img"
          alt="Wishlist Icon" 
          width="116"
          height="120"
        />
        <a href="/account/register">Sign Up</a>
      </div>
    `
    this.wishlistModal.innerHTML = html;
    this.attachEventListeners();
    this.wishlistModal.classList.add('active');
  }

  renderCollectionOrItemCreatedModal(message, imgSrc=window.collectionDemoImg, toast=false) {
    const html = `
      <div class="wishlist__modals-created-content">
        ${!toast ? `
          <img 
            src="${window.confettiIconUrl}" 
            class="wishlist-congrats-img"
            alt="Congrats" 
            width="63"
            height="63"
          />`
          : ''
        }
        <h2>${message}</h2>
        ${!toast ? `
          <img 
            src="${imgSrc}" 
            class="wishlist-created-img"
            alt="Wishlist Icon" 
            width="186"
            height="194"
          />`
          : ''
        }
      </div>
    `;

    this.wishlistModal.classList.add('active');
    this.wishlistModal.innerHTML = html;
    setTimeout(() => {
      this.wishlistModal.classList.remove('active');
    }, 3000);
    this.attachEventListeners();
  }  

  renderWishlistEditModal() {
    // Format expiry_date if it exists
    const expiryDate = this.wishlistCollection?.expiry_date 
      ? new Date(this.wishlistCollection?.expiry_date).toISOString().split("T")[0]
      : '';
    const addressPrivate = this.wishlistCollection?.delivery_address_type === 'private' ? true : false;

    const html = `
      <div class="wishlist__modals-edit-content">
        <h2>Add to Wishlist</h2>

        <form class="wishlist-edit-form">
          <div class="wishlist-info">
            <label>Wishlist Title*</label>
            <input 
              type="text" 
              id="wishlist-title" 
              name="wishlist-title"
              placeholder="26th Birthday-April"
              value="${this.wishlistCollection?.title || ''}"
              required
            />
              
            <label>Expiry Date</label>
            <input 
              type="date" 
              id="expiry-date"
              name="expiry-date"
              value="${expiryDate}"
              required
            />
            <label>Wishlist Note</label>
            <textarea 
              type="text" 
              id="wishlist-note" 
              name="wishlist-note"
              placeholder="A selection of gifts I’d truly appreciate. Thank you for being part of this moment with me xoxo...💕"
              required
            >${this.wishlistCollection?.wishlist_note || ''}</textarea>

            <div class="checkbox-container">
              <input 
                type="checkbox" 
                id="wishlist-status"
                name="wishlist-status"
                ${!this.wishlistCollection?.public ? 'checked' : ''}
              />
              <label for="wishlist-status">Hide Wishist<span>(Only you can see)</span></label>
            </div>
          </div>

          <div class="wishlist-shipping">
            <label>Delivery Address</label>
            <p class="del-address">This is the shipping address that will be publicly displayed on your Wishlist page. Your Wishlist Gifters would be able to fill this information during checkout and payment.</p>
                
            <!-- Accordion 1 -->
            <div class="accordion active">
              <div class="accordion-header">
                <label>Your Address</label>
                <input type="radio" name="wishlist-shipping" value="private" ${addressPrivate ? 'checked' : ''} />
              </div>
              <div class="accordion-content ${addressPrivate ? 'open' : ''}">
                <input type="text" id="wishlist-house-number" name="wishlist-house-number" class="address-input" placeholder="House Number" />
                <input type="text" id="wishlist-apartment" name="wishlist-apartment" class="address-input" placeholder="Apartment, Suite etc. (optional)" />
                <div style="display: flex; gap: 10px;">
                  <input type="text" id="wishlist-country" name="wishlist-country" class="address-input" placeholder="Country" />
                  <input type="text" id="wishlist-postcode" name="wishlist-postcode" class="address-input" placeholder="Postal Code" />
                </div>
                <p class="notice">*Privacy Notice:</p>
                <p class="ship-text">Your shipping address will be visible to your gifters at checkout. 
                  To keep it private, select the Ashluxury Store option below. 
                  Check out our <a href="">Shipping Policy</a>.
                </p>
              </div>
            </div>

            <!-- Accordion 2 -->
            <div class="accordion">
              <div class="accordion-header">
                <label>Ashluxury Store</label>
                <input type="radio" name="wishlist-shipping" value="public" ${addressPrivate ? '' : 'checked'} />
              </div>
              <div class="accordion-content ${addressPrivate ? '' : 'open'}">
                <p class="ash-addr">
                  21B Admiralty Way, Lekki Phase 1,<br>
                  Lagos, Nigeria
                </p>
                <p class="notice">*Notice:</p>
                <p class="ship-text">This option is perfect if you’d like to collect all items purchased 
                  by your gifters at once. You can either pick them up in-store or have 
                  them delivered to your preferred location. 
                  Check out our <a href="">Shipping Policy</a>.
                </p>
              </div>
            </div>

            <div class="consent-container">
              <input 
                type="radio" 
                id="wishlist-consent" 
                name="wishlist-consent" 
                ${this.wishlistCollection?.consent ? 'checked': ''}
              />
              <label for="consent">I consent to displaying the above address publicly on my Wishlist page.</label>
            </div>
            
            <button type="submit" class="wishlist-save-btn">Save Changes</button>
          </div>
        </form>
      </div>

      <script>
        const accordions = document.querySelectorAll('.wishlist__modals-edit-content .accordion');

        accordions.forEach(acc => {
          const header = acc.querySelector('.wishlist__modals-edit-content .accordion-header');
          const content = acc.querySelector('.wishlist__modals-edit-content .accordion-content');
          const radio = acc.querySelector('.wishlist__modals-edit-content input[type="radio"]');

          header.addEventListener('click', () => {
            accordions.forEach(a => {
              a.classList.remove('active');
              a.querySelector('.wishlist__modals-edit-content .accordion-content').classList.remove('open');
              a.querySelector('.wishlist__modals-edit-content input[type="radio"]').checked = false;
            });

            acc.classList.add('active');
            content.classList.add('open');
            radio.checked = true;
          });
        });
      </script>
    `;

    this.wishlistModal.innerHTML = html;
    this.attachEventListeners();
    this.wishlistModal.classList.add('active');

    // Attach the form submit event AFTER it exists in DOM
    const form = this.wishlistModal.querySelector('#wishlist-edit-form');
    if (form) {
      form.addEventListener('submit', (e) => this.updateWishlist(e));
    }
  }

  renderWishlistShareModal(share_url) {
    const html = `
      <div class="wishlist__modals-share-content">
        <h2>Your Wishlist is All Set<br>to Share!</h2>

        <div class="wishlist-share-linkrow">
          <input class="wishlist-share-input" type="text" value="${share_url}" readonly>
          <button type="button">Copy Link</button>
        </div>

        <div class="wishlist-share-social">
          <button
            type="button"
          >
            <img 
              src="${window.facebookIconUrl}" 
              alt="facebook" 
              width="34"
              height="34"
            />
          </button>

          <button
            type="button"
          >
            <img 
              src="${window.snapchatIconUrl}" 
              alt="snapchat" 
              width="34"
              height="34"
            />
          </button>

          <button
            type="button"
          >
            <img 
              src="${window.whatsappIconUrl}" 
              alt="whatsapp" 
              width="34"
              height="34"
            />
          </button>

          <button
            type="button"
          >
            <img 
              src="${window.instagramIconUrl}" 
              alt="instagram" 
              width="34"
              height="34"
            />
          </button>

          <button
            type="button"
          >
            <img 
              src="${window.tiktokIconUrl}" 
              alt="tiktok" 
              width="34"
              height="34"
            />
          </button>
        </div>

        <div class="wishlist-share-actions">
          <button class="wishlist-edit-btn">Edit Wishlist</button>
          <a class="wishlist-view-btn" href="/pages/wishlist/${'share_9856314817Ypz3bKn'}">View Public Wishlist</a>
        </div>
      </div>
    `;

    this.wishlistModal.innerHTML = html;
    this.attachEventListeners();
    this.wishlistModal.classList.add('active');
  }

  async createWishlist(e) {
    e.preventDefault();

    console.log('CREATE WISHLIST FUNCTION HIT');

    const input = this.wishlistModal.querySelector('#collection-title');
    const title = input ? input.value.trim() : '';

    if (!title) {
      alert('Please enter a wishlist title.');
      return;
    }

    const formattedTitle = title.charAt(0).toUpperCase() + title.slice(1);

    const wishlistId = this.customerId || window.customer?.id || null;
    if (!wishlistId) {
      this.showError('User ID not found.');
      return;
    }

    try {
      const response = await fetch(`${wishlist_api}/wishlist/${wishlistId}/collection`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: formattedTitle,
          first_name: this.customerFirstName,
          last_name: this.customerLastName,
          image: null
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create wishlist collection');
      }

      const data = await response.json();
      console.log('Created wishlist collection:', data);

      // Close the modal and show success feedback
      this.renderCollectionOrItemCreatedModal('Collection has been created!');

      setTimeout(() => {
        if (data.collection && data.collection.id) {
          this.wishlist.collections.push(data.collection);

          // Only run in wishlist page
          if (this.wishlistPage) {
            this.renderWishlist();
          }
        }
      }, 3000);

    } catch (err) {
      console.error('Create wishlist error:', err);
      this.showError('Failed to create wishlist. Please try again.');
    }
  }

  async updateWishlist(e) {
    e.preventDefault();

    console.log('UPDATE WISHLIST FUNCTI0N');
    
    
    // const input = this.wishlistModal.querySelector('#collection-title');
    // const title = input ? input.value.trim() : '';
    
    const title = this.wishlistModal.querySelector('#wishlist-title').value();
    const expiry_date = this.wishlistModal.querySelector('#expiry_date').value();
    const wishlist_note = this.wishlistModal.querySelector('#wishlist-note').value();
    const wishlist_public = this.wishlistModal.querySelector('#wishlist-status').value();

    const delivery_address_type = this.wishlistModal.querySelector('#wishlist-shipping').value();

    let delivery_address = {}
    const house_number = this.wishlistModal.querySelector('#wishlist-house-number').value();
    const apartment = this.wishlistModal.querySelector('#wishlist-apartment').value();
    const country = this.wishlistModal.querySelector('#wishlist-country').value();
    const postcode = this.wishlistModal.querySelector('#wishlist-postcode').value();
    
    const consent = this.wishlistModal.querySelector('#wishlist-consent').value();

    if (!title || !expiry_date || !wishlist_note || !wishlist_public || !consent || !delivery_address_type) {
      alert('Please enter the required fields.');
    }

    if (delivery_address_type ==='private') {
      if (!house_number || !apartment || !country || !postcode) {
        alert('Please enter address fields.');
      }
      
      delivery_address = {
        "house_number": house_number,
        "apartment": apartment,
        "country": country,
        "postcode": postcode
      }
    }

    console.log(
      'THE DETAILS - ', 
      title, 
      expiry_date, 
      wishlist_note, 
      wishlist_public, 
      delivery_address_type,
      delivery_address,
      consent
    )

    const formattedTitle = title.charAt(0).toUpperCase() + title.slice(1);

    const wishlistId = this.customerId || window.customer?.id || null;
    if (!wishlistId) {
      this.showError('User ID not found.');
      return;
    }

    try {
      const response = await fetch(`${wishlist_api}/wishlist/${wishlistId}/collection`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          wishlist_id: wishlistId,
          title: formattedTitle,
          expiry_date,
          wishlist_note,
          public: wishlist_public,
          delivery_address_type,
          ...(delivery_address_type === 'private' ? { delivery_address } : {}),
        }),
      });

      if (!response.ok) {
        const err = await response.json().catch(() => ({}));
        throw new Error(err.error || 'Failed to create wishlist collection');
      }

      const data = await response.json();
      console.log('Created wishlist collection:', data);

      // Close the modal and show success feedback
      this.renderCollectionOrItemCreatedModal('Collection has been created!');

      setTimeout(() => {
        if (data.collection && data.collection.id) {
          this.wishlist.collections.push(data.collection);

          // Only run in wishlist page
          if (this.wishlistPage) {
            this.renderWishlist();
          }
        }
      }, 3000);

    } catch (err) {
      console.error('Create wishlist error:', err);
      this.showError('Failed to create wishlist. Please try again.');
    }
  }

}

// Initialize the wishlist manager
document.addEventListener('DOMContentLoaded', () => {
  const wishlistManager = new WishlistManager();
  wishlistManager.init();
});



{/* <div class="wishlist-filter-btns">
  <button class="wishlist-action-btn">
    <img
      src="${window.funnelIconUrl}"
      width="16"
      height="16"
    />
    Filter
  </button>
  <button class="wishlist-action-btn">
    Sort by
    <img
      src="${window.chevronDownIconUrl}"
      width="16"
      height="16"
    />
  </button>
</div> */}