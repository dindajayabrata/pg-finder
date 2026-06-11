const express = require('express');
const router = express.Router();
const { PG } = require('../models/mongoose');

// PG Listings Page
router.get('/listings', async (req, res) => {
    try {
        const { city, minPrice, maxPrice } = req.query;
        const filter = {};

        if (city) {
            filter.city = { $regex: city, $options: 'i' };
        }

        if (minPrice || maxPrice) {
            filter.price = {};
            if (minPrice) filter.price.$gte = parseFloat(minPrice);
            if (maxPrice) filter.price.$lte = parseFloat(maxPrice);
        }

        const pgs = await PG.find(filter);
        res.render('listings', {
            title: 'PG Listings',
            pgs,
            searchParams: req.query
        });
    } catch (err) {
        console.error(err);
        res.redirect('/pgs/listings');
    }
});

// PG Details Page
router.get('/:id', async (req, res) => {
    try {
        const pg = await PG.findById(req.params.id);
        if (!pg) return res.redirect('/pgs/listings');

        res.render('pgs/show', {
            title: pg.name,
            pg
        });
    } catch (err) {
        console.error(err);
        res.redirect('/pgs/listings');
    }
});

module.exports = router;
