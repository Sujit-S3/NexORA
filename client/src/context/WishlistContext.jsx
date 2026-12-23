/* eslint-disable react-refresh/only-export-components */
import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { wishlistService } from '../services/wishlistService';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

const sameId = (left, right) => String(left || '') === String(right || '');

export const WishlistProvider = ({ children }) => {
  const [wishlistItems, setWishlistItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const { isAuthenticated } = useAuth();

  const getLocalWishlist = () => {
    try {
      const saved = localStorage.getItem('nexora_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  };

  const saveLocalWishlist = (items) => {
    localStorage.setItem('nexora_wishlist', JSON.stringify(items));
    setWishlistItems(items);
  };

  const fetchWishlist = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const { data } = await wishlistService.getWishlist();
      const flat = (data.data || []).map(item => {
        if (item.product && item.product._id) {
          return {
            ...item.product,
            wishlistItemId: item._id,
            size: item.size,
            color: item.color
          };
        }
        return item;
      });
      setWishlistItems(flat);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to sync wishlist');
      console.error('Failed to fetch wishlist', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const syncWishlist = useCallback(() => {
    if (isAuthenticated) {
      fetchWishlist();
    } else {
      setWishlistItems(getLocalWishlist());
    }
  }, [isAuthenticated, fetchWishlist]);

  useEffect(() => {
    syncWishlist();
  }, [syncWishlist]);

  // Multi-tab synchronization
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === 'nexora_wishlist' && !isAuthenticated) {
        setWishlistItems(getLocalWishlist());
      }
    };
    window.addEventListener('storage', handleStorageChange);
    return () => window.removeEventListener('storage', handleStorageChange);
  }, [isAuthenticated]);

  const addToWishlist = async (product, size = '', color = '') => {
    if (!product || !product._id) {
      return { success: false, message: 'A valid product is required' };
    }

    const existing = wishlistItems.find((item) => sameId(item._id, product._id)
      && (item.size || '') === size && (item.color || '') === color);
    if (existing) {
      return { success: true, alreadyPresent: true };
    }

    if (isAuthenticated) {
      try {
        setLoading(true);
        setError(null);
        await wishlistService.addToWishlist(product._id, size, color);
        // Refresh from backend to ensure data integrity
        await fetchWishlist();
        return { success: true };
      } catch (err) {
        const message = err.response?.data?.message || err.message || 'Failed to add to wishlist';
        setError(message);
        console.error('Failed to add to wishlist', err);
        return { success: false, message };
      } finally {
        setLoading(false);
      }
    } else {
      const local = getLocalWishlist();
      const localIndex = local.findIndex(item => sameId(item._id, product._id) && (item.size || '') === size && (item.color || '') === color);
      if (localIndex === -1) {
        local.push({ ...product, size, color, wishlistItemId: crypto.randomUUID() });
      } else {
        local[localIndex] = { ...local[localIndex], ...product, size, color };
      }
      saveLocalWishlist(local);
      return { success: true };
    }
  };

  const removeFromWishlist = async (productId, itemId) => {
    if (!productId) return { success: false, message: 'Product ID is required' };

    if (isAuthenticated) {
      try {
        setLoading(true);
        setError(null);
        await wishlistService.removeFromWishlist(productId, itemId);
        // Instant UI update
        setWishlistItems((prev) => prev.filter((item) => !sameId(item._id, productId) || (itemId && item.wishlistItemId !== itemId)));
        return { success: true };
      } catch (err) {
        const message = err.response?.data?.message || err.message || 'Failed to remove from wishlist';
        setError(message);
        console.error('Failed to remove from wishlist', err);
        // Revert UI on failure
        fetchWishlist();
        return { success: false, message };
      } finally {
        setLoading(false);
      }
    } else {
      const local = getLocalWishlist();
      saveLocalWishlist(local.filter((item) => !sameId(item._id, productId) || (itemId && item.wishlistItemId !== itemId)));
      return { success: true };
    }
  };

  const toggleWishlist = async (product, size = '', color = '') => {
    const existing = wishlistItems.find((item) => sameId(item._id, product._id)
      && (item.size || '') === size && (item.color || '') === color);
    if (existing) {
      return removeFromWishlist(product._id, existing.wishlistItemId);
    }
    return addToWishlist(product, size, color);
  };

  // With size/color, checks that exact variant; without, any variant.
  const isInWishlist = (productId, size, color) => wishlistItems.some((item) => sameId(item._id, productId)
    && (size === undefined || (item.size || '') === size)
    && (color === undefined || (item.color || '') === color));

  const clearWishlist = async () => {
    if (isAuthenticated) {
      try {
        setLoading(true);
        await wishlistService.clearWishlist();
        localStorage.removeItem('nexora_wishlist');
        setWishlistItems([]);
        return { success: true };
      } catch (err) {
        const message = err.response?.data?.message || err.message || 'Failed to clear wishlist';
        setError(message);
        console.error('Failed to clear wishlist', err);
        return { success: false, message };
      } finally {
        setLoading(false);
      }
    }
    localStorage.removeItem('nexora_wishlist');
    setWishlistItems([]);
    return { success: true };
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistItems,
        wishlistCount: Math.max(0, wishlistItems.length),
        loading,
        error,
        addToWishlist,
        removeFromWishlist,
        toggleWishlist,
        isInWishlist,
        syncWishlist,
        clearWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error('useWishlist must be used within a WishlistProvider');
  }
  return context;
};

export default WishlistContext;
