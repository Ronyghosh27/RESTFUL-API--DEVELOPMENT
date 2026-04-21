const express = require('express');
const { v4: uuidv4 } = require('uuid');
const cors = require('cors');

const app = express();
app.use(express.json());
app.use(cors());

// ─── In-Memory Data Store ─────────────────────────────────────────────────────

let books = [
  {
    id: "b001",
    title: "The Great Gatsby",
    author: "F. Scott Fitzgerald",
    isbn: "978-0743273565",
    genre: "Classic Fiction",
    year: 1925,
    copies_total: 5,
    copies_available: 3,
    location: "Shelf A-12",
    status: "available",
    created_at: new Date("2024-01-10").toISOString(),
    updated_at: new Date("2024-01-10").toISOString()
  },
  {
    id: "b002",
    title: "Clean Code",
    author: "Robert C. Martin",
    isbn: "978-0132350884",
    genre: "Technology",
    year: 2008,
    copies_total: 3,
    copies_available: 1,
    location: "Shelf C-05",
    status: "available",
    created_at: new Date("2024-01-12").toISOString(),
    updated_at: new Date("2024-03-01").toISOString()
  },
  {
    id: "b003",
    title: "Dune",
    author: "Frank Herbert",
    isbn: "978-0441013593",
    genre: "Science Fiction",
    year: 1965,
    copies_total: 4,
    copies_available: 0,
    location: "Shelf B-08",
    status: "checked_out",
    created_at: new Date("2024-02-01").toISOString(),
    updated_at: new Date("2024-03-15").toISOString()
  }
];

let members = [
  {
    id: "m001",
    name: "Alice Johnson",
    email: "alice@example.com",
    phone: "+1-555-0101",
    membership_type: "premium",
    active_loans: 1,
    max_loans: 10,
    joined_at: new Date("2023-06-01").toISOString(),
    updated_at: new Date("2023-06-01").toISOString()
  },
  {
    id: "m002",
    name: "Bob Smith",
    email: "bob@example.com",
    phone: "+1-555-0102",
    membership_type: "standard",
    active_loans: 2,
    max_loans: 5,
    joined_at: new Date("2023-09-15").toISOString(),
    updated_at: new Date("2023-09-15").toISOString()
  }
];

let loans = [
  {
    id: "l001",
    book_id: "b003",
    member_id: "m001",
    borrowed_at: new Date("2024-03-10").toISOString(),
    due_at: new Date("2024-04-10").toISOString(),
    returned_at: null,
    status: "active",
    notes: ""
  },
  {
    id: "l002",
    book_id: "b002",
    member_id: "m002",
    borrowed_at: new Date("2024-03-01").toISOString(),
    due_at: new Date("2024-04-01").toISOString(),
    returned_at: null,
    status: "overdue",
    notes: "First reminder sent"
  }
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const timestamp = () => new Date().toISOString();

const paginate = (array, page = 1, limit = 10) => {
  const p = Math.max(1, parseInt(page));
  const l = Math.min(100, Math.max(1, parseInt(limit)));
  const start = (p - 1) * l;
  return {
    data: array.slice(start, start + l),
    pagination: {
      total: array.length,
      page: p,
      limit: l,
      total_pages: Math.ceil(array.length / l)
    }
  };
};

const sendError = (res, status, message, details = null) => {
  const body = { success: false, error: { code: status, message } };
  if (details) body.error.details = details;
  return res.status(status).json(body);
};

// ─── ROOT ─────────────────────────────────────────────────────────────────────

app.get('/', (req, res) => {
  res.json({
    name: "Library Inventory API",
    version: "1.0.0",
    description: "RESTful API for managing a library inventory system",
    base_url: `${req.protocol}://${req.get('host')}`,
    endpoints: {
      books:   "/api/v1/books",
      members: "/api/v1/members",
      loans:   "/api/v1/loans",
      stats:   "/api/v1/stats"
    },
    docs: `${req.protocol}://${req.get('host')}/api/v1`
  });
});

// ─── API INFO ─────────────────────────────────────────────────────────────────

app.get('/api/v1', (req, res) => {
  res.json({
    success: true,
    api: "Library Inventory API v1",
    resources: [
      { resource: "Books",   path: "/api/v1/books",   methods: ["GET","POST","PUT","PATCH","DELETE"] },
      { resource: "Members", path: "/api/v1/members", methods: ["GET","POST","PUT","PATCH","DELETE"] },
      { resource: "Loans",   path: "/api/v1/loans",   methods: ["GET","POST","PATCH","DELETE"] },
      { resource: "Stats",   path: "/api/v1/stats",   methods: ["GET"] }
    ]
  });
});

// ═══════════════════════════════════════════════════════════════════════════════
// BOOKS ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════

// GET /api/v1/books  — List all books (with filtering & pagination)
app.get('/api/v1/books', (req, res) => {
  let result = [...books];
  const { genre, author, status, search, page, limit, sort } = req.query;

  if (genre)   result = result.filter(b => b.genre.toLowerCase().includes(genre.toLowerCase()));
  if (author)  result = result.filter(b => b.author.toLowerCase().includes(author.toLowerCase()));
  if (status)  result = result.filter(b => b.status === status);
  if (search)  result = result.filter(b =>
    b.title.toLowerCase().includes(search.toLowerCase()) ||
    b.author.toLowerCase().includes(search.toLowerCase()) ||
    b.isbn.includes(search)
  );

  if (sort === 'title')  result.sort((a,b) => a.title.localeCompare(b.title));
  if (sort === 'year')   result.sort((a,b) => a.year - b.year);
  if (sort === '-year')  result.sort((a,b) => b.year - a.year);

  const { data, pagination } = paginate(result, page, limit);
  res.json({ success: true, ...pagination, data });
});

// GET /api/v1/books/:id  — Get a single book
app.get('/api/v1/books/:id', (req, res) => {
  const book = books.find(b => b.id === req.params.id);
  if (!book) return sendError(res, 404, `Book with ID '${req.params.id}' not found`);

  const activeLoans = loans.filter(l => l.book_id === book.id && l.status !== 'returned');
  res.json({ success: true, data: book, active_loans: activeLoans.length });
});

// POST /api/v1/books  — Create a new book
app.post('/api/v1/books', (req, res) => {
  const { title, author, isbn, genre, year, copies_total, location } = req.body;
  const missing = [];
  if (!title) missing.push('title');
  if (!author) missing.push('author');
  if (!isbn) missing.push('isbn');
  if (missing.length) return sendError(res, 400, 'Missing required fields', { required: missing });

  if (books.find(b => b.isbn === isbn))
    return sendError(res, 409, `A book with ISBN '${isbn}' already exists`);

  const total = Math.max(1, parseInt(copies_total) || 1);
  const book = {
    id: uuidv4(),
    title,
    author,
    isbn,
    genre: genre || 'General',
    year: year ? parseInt(year) : new Date().getFullYear(),
    copies_total: total,
    copies_available: total,
    location: location || 'Unassigned',
    status: 'available',
    created_at: timestamp(),
    updated_at: timestamp()
  };

  books.push(book);
  res.status(201).json({ success: true, message: 'Book created successfully', data: book });
});

// PUT /api/v1/books/:id  — Full update (replace)
app.put('/api/v1/books/:id', (req, res) => {
  const idx = books.findIndex(b => b.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Book with ID '${req.params.id}' not found`);

  const { title, author, isbn, genre, year, copies_total, copies_available, location, status } = req.body;
  if (!title || !author || !isbn)
    return sendError(res, 400, 'title, author, and isbn are required for full update');

  books[idx] = {
    ...books[idx],
    title, author, isbn,
    genre: genre || books[idx].genre,
    year: year ? parseInt(year) : books[idx].year,
    copies_total: copies_total !== undefined ? parseInt(copies_total) : books[idx].copies_total,
    copies_available: copies_available !== undefined ? parseInt(copies_available) : books[idx].copies_available,
    location: location || books[idx].location,
    status: status || books[idx].status,
    updated_at: timestamp()
  };

  res.json({ success: true, message: 'Book updated successfully', data: books[idx] });
});

// PATCH /api/v1/books/:id  — Partial update
app.patch('/api/v1/books/:id', (req, res) => {
  const idx = books.findIndex(b => b.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Book with ID '${req.params.id}' not found`);

  const allowed = ['title','author','isbn','genre','year','copies_total','copies_available','location','status'];
  const updates = {};
  allowed.forEach(key => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });

  books[idx] = { ...books[idx], ...updates, updated_at: timestamp() };
  res.json({ success: true, message: 'Book partially updated', data: books[idx] });
});

// DELETE /api/v1/books/:id  — Delete a book
app.delete('/api/v1/books/:id', (req, res) => {
  const idx = books.findIndex(b => b.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Book with ID '${req.params.id}' not found`);

  const hasActiveLoans = loans.some(l => l.book_id === req.params.id && l.status === 'active');
  if (hasActiveLoans)
    return sendError(res, 409, 'Cannot delete book with active loans. Return all copies first.');

  const [deleted] = books.splice(idx, 1);
  res.json({ success: true, message: 'Book deleted successfully', data: { id: deleted.id, title: deleted.title } });
});

// ═══════════════════════════════════════════════════════════════════════════════
// MEMBERS ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/v1/members', (req, res) => {
  let result = [...members];
  const { membership_type, search, page, limit } = req.query;

  if (membership_type) result = result.filter(m => m.membership_type === membership_type);
  if (search) result = result.filter(m =>
    m.name.toLowerCase().includes(search.toLowerCase()) ||
    m.email.toLowerCase().includes(search.toLowerCase())
  );

  const { data, pagination } = paginate(result, page, limit);
  res.json({ success: true, ...pagination, data });
});

app.get('/api/v1/members/:id', (req, res) => {
  const member = members.find(m => m.id === req.params.id);
  if (!member) return sendError(res, 404, `Member with ID '${req.params.id}' not found`);

  const memberLoans = loans.filter(l => l.member_id === member.id);
  res.json({ success: true, data: member, loan_history: memberLoans });
});

app.post('/api/v1/members', (req, res) => {
  const { name, email, phone, membership_type } = req.body;
  if (!name || !email) return sendError(res, 400, 'name and email are required');
  if (members.find(m => m.email === email))
    return sendError(res, 409, `Member with email '${email}' already exists`);

  const validTypes = ['standard', 'premium', 'student'];
  const type = validTypes.includes(membership_type) ? membership_type : 'standard';
  const maxLoans = { standard: 5, premium: 10, student: 3 };

  const member = {
    id: uuidv4(),
    name, email,
    phone: phone || '',
    membership_type: type,
    active_loans: 0,
    max_loans: maxLoans[type],
    joined_at: timestamp(),
    updated_at: timestamp()
  };

  members.push(member);
  res.status(201).json({ success: true, message: 'Member registered successfully', data: member });
});

app.put('/api/v1/members/:id', (req, res) => {
  const idx = members.findIndex(m => m.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Member with ID '${req.params.id}' not found`);

  const { name, email, phone, membership_type } = req.body;
  if (!name || !email) return sendError(res, 400, 'name and email are required');

  members[idx] = { ...members[idx], name, email, phone: phone || '', membership_type: membership_type || members[idx].membership_type, updated_at: timestamp() };
  res.json({ success: true, message: 'Member updated successfully', data: members[idx] });
});

app.patch('/api/v1/members/:id', (req, res) => {
  const idx = members.findIndex(m => m.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Member with ID '${req.params.id}' not found`);

  const allowed = ['name','email','phone','membership_type'];
  const updates = {};
  allowed.forEach(key => { if (req.body[key] !== undefined) updates[key] = req.body[key]; });
  members[idx] = { ...members[idx], ...updates, updated_at: timestamp() };
  res.json({ success: true, message: 'Member updated', data: members[idx] });
});

app.delete('/api/v1/members/:id', (req, res) => {
  const idx = members.findIndex(m => m.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Member with ID '${req.params.id}' not found`);

  const hasActiveLoans = loans.some(l => l.member_id === req.params.id && l.status === 'active');
  if (hasActiveLoans) return sendError(res, 409, 'Cannot delete member with active loans');

  const [deleted] = members.splice(idx, 1);
  res.json({ success: true, message: 'Member deleted', data: { id: deleted.id, name: deleted.name } });
});

// ═══════════════════════════════════════════════════════════════════════════════
// LOANS ENDPOINTS
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/v1/loans', (req, res) => {
  let result = [...loans];
  const { status, member_id, book_id, page, limit } = req.query;

  if (status)    result = result.filter(l => l.status === status);
  if (member_id) result = result.filter(l => l.member_id === member_id);
  if (book_id)   result = result.filter(l => l.book_id === book_id);

  // Enrich with book & member info
  const enriched = result.map(l => ({
    ...l,
    book:   books.find(b => b.id === l.book_id)   ? { id: l.book_id,   title: books.find(b=>b.id===l.book_id).title }   : null,
    member: members.find(m => m.id === l.member_id) ? { id: l.member_id, name: members.find(m=>m.id===l.member_id).name } : null
  }));

  const { data, pagination } = paginate(enriched, page, limit);
  res.json({ success: true, ...pagination, data });
});

app.get('/api/v1/loans/:id', (req, res) => {
  const loan = loans.find(l => l.id === req.params.id);
  if (!loan) return sendError(res, 404, `Loan with ID '${req.params.id}' not found`);

  res.json({
    success: true,
    data: {
      ...loan,
      book:   books.find(b => b.id === loan.book_id)     || null,
      member: members.find(m => m.id === loan.member_id) || null
    }
  });
});

// POST /api/v1/loans  — Borrow a book
app.post('/api/v1/loans', (req, res) => {
  const { book_id, member_id, due_days = 30, notes } = req.body;
  if (!book_id || !member_id) return sendError(res, 400, 'book_id and member_id are required');

  const book = books.find(b => b.id === book_id);
  if (!book) return sendError(res, 404, `Book '${book_id}' not found`);
  if (book.copies_available < 1) return sendError(res, 409, 'No copies available for this book');

  const member = members.find(m => m.id === member_id);
  if (!member) return sendError(res, 404, `Member '${member_id}' not found`);
  if (member.active_loans >= member.max_loans)
    return sendError(res, 409, `Member has reached maximum loan limit (${member.max_loans})`);

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + parseInt(due_days));

  const loan = {
    id: uuidv4(),
    book_id, member_id,
    borrowed_at: timestamp(),
    due_at: dueDate.toISOString(),
    returned_at: null,
    status: 'active',
    notes: notes || ''
  };

  loans.push(loan);

  // Update book & member
  const bIdx = books.findIndex(b => b.id === book_id);
  books[bIdx].copies_available -= 1;
  if (books[bIdx].copies_available === 0) books[bIdx].status = 'checked_out';
  books[bIdx].updated_at = timestamp();

  const mIdx = members.findIndex(m => m.id === member_id);
  members[mIdx].active_loans += 1;
  members[mIdx].updated_at = timestamp();

  res.status(201).json({ success: true, message: 'Book borrowed successfully', data: loan });
});

// PATCH /api/v1/loans/:id/return  — Return a book
app.patch('/api/v1/loans/:id/return', (req, res) => {
  const idx = loans.findIndex(l => l.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Loan '${req.params.id}' not found`);
  if (loans[idx].status === 'returned') return sendError(res, 409, 'This book has already been returned');

  loans[idx].returned_at = timestamp();
  loans[idx].status = 'returned';
  if (req.body.notes) loans[idx].notes = req.body.notes;

  const bIdx = books.findIndex(b => b.id === loans[idx].book_id);
  books[bIdx].copies_available += 1;
  books[bIdx].status = 'available';
  books[bIdx].updated_at = timestamp();

  const mIdx = members.findIndex(m => m.id === loans[idx].member_id);
  members[mIdx].active_loans = Math.max(0, members[mIdx].active_loans - 1);
  members[mIdx].updated_at = timestamp();

  res.json({ success: true, message: 'Book returned successfully', data: loans[idx] });
});

// PATCH /api/v1/loans/:id  — Update loan (e.g. extend due date)
app.patch('/api/v1/loans/:id', (req, res) => {
  const idx = loans.findIndex(l => l.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Loan '${req.params.id}' not found`);

  const { due_at, notes, status } = req.body;
  if (due_at) loans[idx].due_at = due_at;
  if (notes !== undefined) loans[idx].notes = notes;
  if (status) loans[idx].status = status;

  res.json({ success: true, message: 'Loan updated', data: loans[idx] });
});

// DELETE /api/v1/loans/:id  — Cancel/delete a loan record
app.delete('/api/v1/loans/:id', (req, res) => {
  const idx = loans.findIndex(l => l.id === req.params.id);
  if (idx === -1) return sendError(res, 404, `Loan '${req.params.id}' not found`);
  if (loans[idx].status === 'active') return sendError(res, 409, 'Cannot delete an active loan. Return the book first.');

  const [deleted] = loans.splice(idx, 1);
  res.json({ success: true, message: 'Loan record deleted', data: { id: deleted.id } });
});

// ═══════════════════════════════════════════════════════════════════════════════
// STATS ENDPOINT
// ═══════════════════════════════════════════════════════════════════════════════

app.get('/api/v1/stats', (req, res) => {
  res.json({
    success: true,
    data: {
      books: {
        total: books.length,
        available: books.filter(b => b.status === 'available').length,
        checked_out: books.filter(b => b.status === 'checked_out').length,
        total_copies: books.reduce((s,b) => s + b.copies_total, 0),
        available_copies: books.reduce((s,b) => s + b.copies_available, 0)
      },
      members: {
        total: members.length,
        by_type: {
          standard: members.filter(m => m.membership_type === 'standard').length,
          premium: members.filter(m => m.membership_type === 'premium').length,
          student: members.filter(m => m.membership_type === 'student').length
        }
      },
      loans: {
        total: loans.length,
        active: loans.filter(l => l.status === 'active').length,
        overdue: loans.filter(l => l.status === 'overdue').length,
        returned: loans.filter(l => l.status === 'returned').length
      }
    }
  });
});

// ─── 404 & Error Handler ─────────────────────────────────────────────────────

app.use((req, res) => sendError(res, 404, `Route '${req.method} ${req.path}' not found`));
app.use((err, req, res, next) => {
  console.error(err.stack);
  sendError(res, 500, 'Internal server error');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Library API running on http://localhost:${PORT}`));
module.exports = app;