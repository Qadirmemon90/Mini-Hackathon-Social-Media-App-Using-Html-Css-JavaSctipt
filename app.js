let allPosts = [];
let currentUser = null;
let postsContainer = null;
let noPostsMessage = null;

const STORAGE_KEY_POSTS = 'socialMediaPosts';
const STORAGE_KEY_USERS = 'socialMediaUsers';
const STORAGE_KEY_LOGGED_IN_USER = 'socialMediaLoggedInUser';

function showView(viewId) {
    document.querySelectorAll('.view-section').forEach(section => {
        section.style.display = 'none';
    });
    document.getElementById(viewId + '-view').style.display = 'block';

    const header = document.getElementById('app-header');
    if (viewId === 'feed') {
        header.style.display = 'block';
        if (currentUser) {
            document.getElementById('welcome-message').textContent = `Welcome, ${currentUser.name}`;
        }
    } else {
        header.style.display = 'none';
    }
}

function getUsers() {
    const users = localStorage.getItem(STORAGE_KEY_USERS);
    return users ? JSON.parse(users) : [];
}

function saveUsers(users) {
    localStorage.setItem(STORAGE_KEY_USERS, JSON.stringify(users));
}

document.getElementById('signup-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const name = document.getElementById('signup-name').value.trim();
    const email = document.getElementById('signup-email').value.trim();
    const password = document.getElementById('signup-password').value;
    const errorElement = document.getElementById('signup-error');

    const users = getUsers();

    if (users.find(u => u.email === email)) {
        errorElement.textContent = 'This email is already registered.';
        errorElement.style.display = 'block';
        return;
    }

    const newUser = { name, email, password };
    users.push(newUser);
    saveUsers(users);

    localStorage.setItem(STORAGE_KEY_LOGGED_IN_USER, JSON.stringify(newUser));
    currentUser = newUser;

    this.reset();
    errorElement.style.display = 'none';
    checkAuth();
});

document.getElementById('login-form').addEventListener('submit', function (event) {
    event.preventDefault();
    const email = document.getElementById('login-email').value.trim();
    const password = document.getElementById('login-password').value;
    const errorElement = document.getElementById('login-error');

    const users = getUsers();
    const user = users.find(u => u.email === email && u.password === password);

    if (user) {
        localStorage.setItem(STORAGE_KEY_LOGGED_IN_USER, JSON.stringify(user));
        currentUser = user;
        this.reset();
        errorElement.style.display = 'none';
        checkAuth();
    } else {
        errorElement.textContent = 'Invalid email or password.';
        errorElement.style.display = 'block';
    }
});

function handleLogout() {
    localStorage.removeItem(STORAGE_KEY_LOGGED_IN_USER);
    currentUser = null;
    showView('login');
}

function checkAuth() {
    const loggedInUser = localStorage.getItem(STORAGE_KEY_LOGGED_IN_USER);
    if (loggedInUser) {
        currentUser = JSON.parse(loggedInUser);
        showView('feed');
        loadPosts();
        filterAndSortPosts();
    } else {
        showView('login');
    }
}

function loadPosts() {
    const storedPosts = localStorage.getItem(STORAGE_KEY_POSTS);
    allPosts = storedPosts ? JSON.parse(storedPosts) : [];
}

function savePosts() {
    localStorage.setItem(STORAGE_KEY_POSTS, JSON.stringify(allPosts));
}

document.getElementById('post-form').addEventListener('submit', function (event) {
    event.preventDefault();

    if (!currentUser) {
        console.error("Error: Cannot create post. User is not authenticated.");
        handleLogout();
        return;
    }

    const text = document.getElementById('post-text').value.trim();
    const imageUrl = document.getElementById('post-image-url').value.trim();

    if (!text) {
        console.warn("Post text is empty, preventing post creation.");
        return;
    }

    const newPost = {
        id: Date.now(),
        author: currentUser.name,
        text: text,
        imageUrl: imageUrl || null,
        timestamp: new Date().toISOString(),
        likes: 0,
        likedBy: [],
    };

    allPosts.unshift(newPost);

    try {
        savePosts();
        filterAndSortPosts();
    } catch (e) {
        console.error("Error saving posts:", e);
    }

    this.reset();
});

function hideModal(modalId) {
    document.getElementById(modalId).classList.remove('flex');
    document.getElementById(modalId).classList.add('hidden');
}

function showDeleteModal(postId) {
    const modal = document.getElementById('confirmation-modal');
    const confirmButton = document.getElementById('confirm-delete-button');

    confirmButton.onclick = () => {
        deletePost(postId);
        hideModal('confirmation-modal');
    };

    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

function deletePost(postId) {
    allPosts = allPosts.filter(post => post.id !== postId);
    savePosts();
    filterAndSortPosts();
}

function showEditModal(postId) {
    const post = allPosts.find(p => p.id === postId);
    if (!post) {
        console.error(`Post with ID ${postId} not found for editing.`);
        return;
    }

    document.getElementById('edit-post-id').value = postId;
    document.getElementById('edit-text').value = post.text;
    document.getElementById('edit-image-url').value = post.imageUrl || '';

    const modal = document.getElementById('edit-modal');
    modal.classList.remove('hidden');
    modal.classList.add('flex');
}

document.getElementById('edit-form').addEventListener('submit', function (event) {
    event.preventDefault();

    const postId = parseInt(document.getElementById('edit-post-id').value);
    const newText = document.getElementById('edit-text').value.trim();
    const newImageUrl = document.getElementById('edit-image-url').value.trim() || null;

    if (!newText) {
        console.warn("Edit text is empty, preventing update.");
        return;
    }

    const postIndex = allPosts.findIndex(p => p.id === postId);
    if (postIndex !== -1) {
        allPosts[postIndex].text = newText;
        allPosts[postIndex].imageUrl = newImageUrl;

        allPosts[postIndex].timestamp = new Date().toISOString();

        savePosts();
        filterAndSortPosts();
        hideModal('edit-modal');
    } else {
        console.error(`Attempted to save edit for non-existent post ID: ${postId}`);
    }
});

function toggleLike(postId) {
    const post = allPosts.find(p => p.id === postId);
    if (!post) return;

    const userEmail = currentUser.email;
    const isLiked = post.likedBy.includes(userEmail);

    if (isLiked) {
        post.likedBy = post.likedBy.filter(email => email !== userEmail);
        post.likes -= 1;
    } else {
        post.likedBy.push(userEmail);
        post.likes += 1;
    }

    savePosts();
    filterAndSortPosts();
}

function renderPosts(postsToRender) {
    postsContainer.innerHTML = '';

    if (postsToRender.length === 0) {
        noPostsMessage.style.display = 'block';
        return;
    }
    noPostsMessage.style.display = 'none';

    postsToRender.forEach(post => {
        const postElement = createPostElement(post);
        postsContainer.appendChild(postElement);
    });
}

function createPostElement(post) {
    const isLiked = currentUser && post.likedBy.includes(currentUser.email);
    const date = new Date(post.timestamp).toLocaleString();
    const isMyPost = currentUser && post.author === currentUser.name;

    const postCard = document.createElement('div');
    postCard.className = 'bg-white p-6 rounded-xl shadow-lg border border-gray-100';
    postCard.innerHTML = `
                <div class="flex justify-between items-start mb-3">
                    <div>
                        <span class="font-bold text-lg text-indigo-600">${post.author}</span>
                        <p class="text-xs text-gray-500 mt-0.5">${date}</p>
                    </div>
                    ${isMyPost ? `
                        <div class="flex space-x-2">
                            <button onclick="showEditModal(${post.id})" class="text-indigo-400 hover:text-indigo-600 transition p-2" title="Edit Post">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zm-1.615 7.103l-2.078 2.078-4.485 4.485c-.8.8-2.28 1.15-3.324 0l-1.414-1.414c-1.15-1.044-.8-2.524 0-3.324l4.485-4.485 2.078-2.078 4.607 4.607z"/>
                                </svg>
                            </button>
                            <button onclick="showDeleteModal(${post.id})" class="text-red-400 hover:text-red-600 transition p-2" title="Delete Post">
                                <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                                    <path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm4 0a1 1 0 10-2 0v6a1 1 0 102 0V8z" clip-rule="evenodd" />
                                </svg>
                            </button>
                        </div>
                    ` : ''}
                </div>

                <p class="text-gray-800 mb-4 whitespace-pre-wrap">${post.text}</p>

                ${post.imageUrl ? `
                    <div class="mb-4">
                        <img src="${post.imageUrl}" alt="Post Image"
                            onerror="this.onerror=null;this.src='https://placehold.co/600x400/CCCCCC/333333?text=Image+Not+Found';"
                            class="w-full h-auto max-h-96 object-cover rounded-lg shadow-md">
                    </div>
                ` : ''}

                <div class="flex items-center space-x-6 pt-3 border-t border-gray-100">
                    <button onclick="toggleLike(${post.id})" class="flex items-center space-x-1 text-gray-600 hover:text-gray-800 transition">
                        <span class="heart-icon text-xl ${isLiked ? 'liked' : 'text-gray-400'}" style="line-height: 1;">
                            ${isLiked ? '❤️' : '🤍'}
                        </span>
                        <span class="font-medium text-sm">${post.likes} Likes</span>
                    </button>
                </div>
            `;
    return postCard;
}

function filterAndSortPosts() {
    if (!noPostsMessage || !postsContainer) {
        console.warn("DOM elements (postsContainer, noPostsMessage) not ready yet.");
        return;
    }

    let posts = [...allPosts];

    const searchText = document.getElementById('search-input').value.toLowerCase().trim();
    if (searchText) {
        posts = posts.filter(post => post.text.toLowerCase().includes(searchText));
    }

    const sortType = document.getElementById('sort-select').value;
    switch (sortType) {
        case 'oldest':
            posts.sort((a, b) => a.id - b.id);
            break;
        case 'liked':
            posts.sort((a, b) => b.likes - a.likes || b.id - a.id);
            break;
        case 'latest':
        default:
            posts.sort((a, b) => b.id - a.id);
            break;
    }

    renderPosts(posts);
}

window.onload = function () {
    postsContainer = document.getElementById('posts-container');
    noPostsMessage = document.getElementById('no-posts-message');

    checkAuth();
    document.addEventListener('keydown', function (event) {
        if (event.key === "Escape") {
            hideModal('confirmation-modal');
            hideModal('edit-modal');
        }
    });
};

if (getUsers().length === 0) {
    saveUsers([
        { name: "Demo User", email: "test@app.com", password: "password" }
    ]);
}