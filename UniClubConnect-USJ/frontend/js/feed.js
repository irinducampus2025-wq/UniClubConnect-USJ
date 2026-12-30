// ============================================================================
//  SOCIAL FEED & MENTORSHIP Q&A CONTROLLER (Pure Vanilla JS — Full Post CRUD)
//  File: frontend/js/feed.js
// ============================================================================

document.addEventListener('DOMContentLoaded', async () => {
    const {
        api,
        auth,
        icons,
        toast,
        escapeHtml,
        getErrMsg,
        renderAvatar,
        renderLoader,
        renderEmptyState,
        validateForm,
        clearFormErrors,
    } = window.UCC;

    const composerMount = document.getElementById('feed-composer-mount');
    const typeTabs = document.getElementById('feed-type-tabs');
    const postsMount = document.getElementById('feed-posts-mount');

    const editPostModal = document.getElementById('edit-post-modal');
    const editPostForm = document.getElementById('edit-post-form');
    const editPostTitle = document.getElementById('edit-post-title');
    const editPostContent = document.getElementById('edit-post-content');

    let filterType = '';
    let posts = [];
    let editingPostId = null;
    const openComments = {};
    const commentMap = {};

    function closeEditModal() {
        editPostModal.classList.add('hidden');
        editingPostId = null;
    }

    editPostModal?.addEventListener('click', (e) => {
        if (e.target === editPostModal) closeEditModal();
    });
    document.getElementById('edit-post-cancel')?.addEventListener('click', closeEditModal);

    editPostForm?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!editingPostId) return;
        const ok = validateForm(editPostForm, [
            { id: 'edit-post-content', required: true, minLength: 5, label: 'Content' },
        ]);
        if (!ok) return;

        const title = editPostTitle.value.trim();
        const content = editPostContent.value.trim();
        try {
            await api.put(`/posts/${editingPostId}`, { title, content });
            posts = posts.map((p) => (p.id === editingPostId ? { ...p, title: title || p.title, content } : p));
            toast.success('Post updated!');
            closeEditModal();
            renderPosts();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });

    function renderComposer(user) {
        if (user) {
            composerMount.innerHTML = `
                <form id="feed-post-form" novalidate class="am-card" style="margin-bottom:24px;display:flex;flex-direction:column;gap:12px;">
                    <div style="display:flex;gap:12px;align-items:center;">
                        ${renderAvatar(user.avatar_url, user.full_name, 42)}
                        <input id="post-title" class="am-input" placeholder="Optional headline..." />
                    </div>
                    <div>
                        <textarea id="post-content" class="am-textarea" style="min-height:84px;" required placeholder="Share an update, ask a club mentorship question, or pitch a project idea..."></textarea>
                    </div>
                    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:10px;">
                        <div style="display:flex;gap:10px;flex-wrap:wrap;">
                            <select id="post-type" class="am-select" style="width:auto;">
                                <option value="general">General</option>
                                <option value="question">Mentorship Q&amp;A</option>
                                <option value="idea">Club Idea</option>
                                <option value="announcement">Announcement</option>
                                <option value="achievement">Achievement</option>
                            </select>
                            <input id="post-tags" class="am-input" style="width:170px;" placeholder="tags, js, usj" />
                        </div>
                        <button type="submit" class="cir-btn cir-btn--primary cir-btn--sm">
                            ${icons.send(14)}
                            <span>Publish</span>
                        </button>
                    </div>
                </form>
            `;

            const postForm = document.getElementById('feed-post-form');
            postForm?.addEventListener('submit', async (e) => {
                e.preventDefault();
                const ok = validateForm(postForm, [
                    { id: 'post-content', required: true, minLength: 5, label: 'Post content' },
                ]);
                if (!ok) return;

                const title = document.getElementById('post-title').value.trim();
                const content = document.getElementById('post-content').value.trim();
                const post_type = document.getElementById('post-type').value;
                const tags = document.getElementById('post-tags').value.trim();
                try {
                    const res = await api.post('/posts', { title, content, post_type, tags });
                    posts = [res.post, ...posts];
                    postForm.reset();
                    clearFormErrors(postForm);
                    renderPosts();
                    toast.success('Published to USJ feed!');
                } catch (err) {
                    toast.error(getErrMsg(err));
                }
            });
        } else {
            composerMount.innerHTML = `
                <div class="am-card" style="margin-bottom:24px;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:14px;">
                    <span style="color:#c4bdd6;">Sign in to publish posts, ask mentorship questions, like, and comment.</span>
                    <a href="login.html" class="cir-btn cir-btn--primary cir-btn--sm">
                        <span>Sign In</span>
                        ${icons.arrowUpRight(15)}
                    </a>
                </div>
            `;
        }
    }

    function renderPosts() {
        const user = auth.getUser();
        if (!posts.length) {
            postsMount.innerHTML = renderEmptyState('No posts in this category yet', 'Be the first to share an update or mentorship question!');
            return;
        }

        postsMount.innerHTML = `
            <div style="display:flex;flex-direction:column;gap:18px;">
                ${posts.map((p) => {
                    const typeCls = p.post_type === 'question' ? 'am-chip--coral' : p.post_type === 'achievement' ? 'am-chip--emerald' : '';
                    const canManage = Boolean(user && (user.id === p.user_id || user.role === 'admin'));
                    const isCommentsOpen = Boolean(openComments[p.id]);
                    const comments = commentMap[p.id] || [];

                    return `
                        <article class="am-card" data-post-card="${p.id}">
                            <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px;">
                                <a href="profile.html?id=${encodeURIComponent(p.user_id)}" style="display:flex;gap:12px;align-items:center;">
                                    ${renderAvatar(p.author_avatar, p.author_name, 44)}
                                    <div>
                                        <div style="color:#fff;font-weight:700;">${escapeHtml(p.author_name)}</div>
                                        <div style="font-size:12.5px;color:#9c96b2;">
                                            ${escapeHtml(p.author_headline || p.author_faculty || '')}
                                            ${p.club_name ? ` • ${escapeHtml(p.club_name)}` : ''}
                                        </div>
                                    </div>
                                </a>
                                <div style="display:flex;gap:8px;align-items:center;">
                                    <span class="am-chip ${typeCls}">${escapeHtml(p.post_type)}</span>
                                    ${canManage ? `
                                        <button type="button" data-edit-post="${p.id}" style="background:transparent;border:0;color:#937AFF;cursor:pointer;" title="Edit post">${icons.edit(15)}</button>
                                        <button type="button" data-delete-post="${p.id}" style="background:transparent;border:0;color:#ff8585;cursor:pointer;" title="Delete post">${icons.trash(15)}</button>
                                    ` : ''}
                                </div>
                            </div>

                            ${p.title ? `<h3 style="font-size:19px;margin-bottom:6px;">${escapeHtml(p.title)}</h3>` : ''}
                            <p style="color:#d0c9e4;line-height:1.7;margin-bottom:14px;white-space:pre-wrap;">${escapeHtml(p.content)}</p>

                            <div style="display:flex;gap:12px;border-top:1px solid rgba(255,255,255,0.06);padding-top:12px;">
                                <button
                                    type="button"
                                    data-like-post="${p.id}"
                                    style="display:inline-flex;align-items:center;gap:6px;background:${p.is_liked ? 'rgba(255,83,83,0.18)' : 'rgba(255,255,255,0.04)'};border:1px solid rgba(255,255,255,0.1);color:${p.is_liked ? '#ff7c7c' : '#cbc4dc'};padding:7px 14px;border-radius:999px;cursor:pointer;font-size:13px;"
                                >
                                    ${icons.heart(14)} ${Number(p.like_count || 0)}
                                </button>
                                <button
                                    type="button"
                                    data-toggle-comments="${p.id}"
                                    style="display:inline-flex;align-items:center;gap:6px;background:rgba(255,255,255,0.04);border:1px solid rgba(255,255,255,0.1);color:#cbc4dc;padding:7px 14px;border-radius:999px;cursor:pointer;font-size:13px;"
                                >
                                    ${icons.messageSquare(14)} ${Number(p.comment_count || 0)} Comments
                                </button>
                            </div>

                            ${isCommentsOpen ? `
                                <div style="margin-top:14px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.06);display:flex;flex-direction:column;gap:10px;">
                                    ${comments.map((c) => {
                                        const canDelComment = Boolean(user && (user.id === c.user_id || user.role === 'admin'));
                                        return `
                                            <div style="padding:12px;border-radius:12px;background:rgba(255,255,255,0.03);display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                                                <div style="display:flex;gap:10px;">
                                                    ${renderAvatar(c.author_avatar, c.author_name, 30)}
                                                    <div>
                                                        <div style="font-size:13px;font-weight:700;color:#fff;">${escapeHtml(c.author_name)}</div>
                                                        <div style="font-size:13.5px;color:#c2bcd4;">${escapeHtml(c.content)}</div>
                                                    </div>
                                                </div>
                                                ${canDelComment ? `<button type="button" data-delete-comment="${c.id}" data-comment-post="${p.id}" style="background:transparent;border:0;color:#ff8585;cursor:pointer;" title="Delete comment">${icons.trash(13)}</button>` : ''}
                                            </div>
                                        `;
                                    }).join('')}
                                    ${user ? `
                                        <form data-comment-form="${p.id}" style="display:flex;gap:8px;">
                                            <input class="am-input" name="content" required placeholder="Write a helpful reply..." />
                                            <button type="submit" class="cir-btn cir-btn--primary cir-btn--sm"><span>Reply</span></button>
                                        </form>
                                    ` : ''}
                                </div>
                            ` : ''}
                        </article>
                    `;
                }).join('')}
            </div>
        `;
    }

    async function loadPosts() {
        postsMount.innerHTML = renderLoader('Loading campus feed...');
        try {
            const params = filterType ? { post_type: filterType } : {};
            const res = await api.get('/posts', params);
            posts = res.posts || [];
            renderPosts();
        } catch (err) {
            toast.error(getErrMsg(err));
            postsMount.innerHTML = renderEmptyState('Unable to load feed', getErrMsg(err));
        }
    }

    const user = await auth.verifySession();
    renderComposer(user);
    loadPosts();

    typeTabs.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-type]');
        if (!btn) return;
        filterType = btn.dataset.type;
        typeTabs.querySelectorAll('[data-type]').forEach((el) => {
            el.classList.toggle('active', el.dataset.type === filterType);
        });
        loadPosts();
    });

    postsMount.addEventListener('click', async (e) => {
        const likeBtn = e.target.closest('[data-like-post]');
        if (likeBtn) {
            const postId = Number(likeBtn.dataset.likePost);
            if (!auth.isAuthenticated()) {
                toast.error('Sign in to like posts.');
                return;
            }
            try {
                const res = await api.post(`/posts/${postId}/like`);
                posts = posts.map((p) => (p.id === postId ? { ...p, is_liked: res.is_liked, like_count: res.like_count } : p));
                renderPosts();
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const editBtn = e.target.closest('[data-edit-post]');
        if (editBtn) {
            const postId = Number(editBtn.dataset.editPost);
            const target = posts.find((p) => p.id === postId);
            if (!target) return;
            editingPostId = postId;
            clearFormErrors(editPostForm);
            editPostTitle.value = target.title || '';
            editPostContent.value = target.content || '';
            editPostModal.classList.remove('hidden');
            return;
        }

        const delBtn = e.target.closest('[data-delete-post]');
        if (delBtn) {
            const postId = Number(delBtn.dataset.deletePost);
            if (!window.confirm('Delete this post?')) return;
            try {
                await api.delete(`/posts/${postId}`);
                posts = posts.filter((p) => p.id !== postId);
                renderPosts();
                toast.success('Post deleted.');
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const delCommBtn = e.target.closest('[data-delete-comment]');
        if (delCommBtn) {
            const commentId = Number(delCommBtn.dataset.deleteComment);
            const postId = Number(delCommBtn.dataset.commentPost);
            try {
                await api.delete(`/comments/${commentId}`);
                commentMap[postId] = (commentMap[postId] || []).filter((c) => c.id !== commentId);
                posts = posts.map((p) => (p.id === postId ? { ...p, comment_count: Math.max(0, Number(p.comment_count || 1) - 1) } : p));
                renderPosts();
                toast.success('Comment deleted.');
            } catch (err) {
                toast.error(getErrMsg(err));
            }
            return;
        }

        const commBtn = e.target.closest('[data-toggle-comments]');
        if (commBtn) {
            const postId = Number(commBtn.dataset.toggleComments);
            openComments[postId] = !openComments[postId];
            if (openComments[postId] && !commentMap[postId]) {
                try {
                    const res = await api.get(`/comments/post/${postId}`);
                    commentMap[postId] = res.comments || [];
                } catch {
                    commentMap[postId] = [];
                }
            }
            renderPosts();
        }
    });

    postsMount.addEventListener('submit', async (e) => {
        const form = e.target.closest('[data-comment-form]');
        if (!form) return;
        e.preventDefault();
        if (!auth.isAuthenticated()) {
            toast.error('Sign in to comment.');
            return;
        }
        const postId = Number(form.dataset.commentForm);
        const input = form.querySelector('input[name="content"]');
        const content = (input?.value || '').trim();
        if (!content) return;
        try {
            const res = await api.post(`/comments/post/${postId}`, { content });
            commentMap[postId] = [...(commentMap[postId] || []), res.comment];
            posts = posts.map((p) => (p.id === postId ? { ...p, comment_count: Number(p.comment_count || 0) + 1 } : p));
            renderPosts();
        } catch (err) {
            toast.error(getErrMsg(err));
        }
    });
});
