/* =====================================
   CHARGESMART OPTIMIZATION ENGINE
   Weighted Sum Model (WSM)
===================================== */


/* =====================================
   STEP 1: GET CURRENT AVAILABILITY
===================================== */

function getCurrentOptimizationStations() {

    const selectedDate =
        typeof activeSchedulerDate !== "undefined" &&
        activeSchedulerDate
            ? activeSchedulerDate
            : getTodayString();

    const bookings = getBookings();

    return demoStations.map(station => {

        // Find bookings for this station and date
        const stationBookings = bookings.filter(booking => {

            const bookingStation =
                booking.stationName ||
                booking.station ||
                "";

            const bookingDate =
                booking.date ||
                booking.bookingDate ||
                "";

            return (
                bookingStation === station.name &&
                bookingDate === selectedDate
            );
        });

        // Get booked time slots
        const bookedTimes = new Set(
            stationBookings
                .map(booking =>
                    booking.slotTime ||
                    booking.timeSlot ||
                    booking.time ||
                    booking.slot ||
                    ""
                )
                .filter(Boolean)
        );

        // Calculate remaining future slots
        const futureSlots = TIME_SLOTS.filter(slot =>
            !isSlotPast(selectedDate, slot)
        );

        const availableSlots = futureSlots.filter(slot =>
            !bookedTimes.has(slot)
        );

        // Fallback: count bookings even if a slot label
        // does not exactly match the TIME_SLOTS format.
        const remainingSlots = Math.max(
            0,
            futureSlots.length -
            Math.max(bookedTimes.size, stationBookings.length)
        );

        return {
            ...station,

            slots: Math.min(
                availableSlots.length,
                remainingSlots
            ),

            status:
                remainingSlots > 0
                    ? "available"
                    : "busy"
        };
    });
}


/* =====================================
   STEP 2: WEIGHTED SUM MODEL
===================================== */

function optimizeChargingStations(stations) {

    const availableStations = stations.filter(
        station =>
            station.status === "available" &&
            station.slots > 0
    );

    if (availableStations.length === 0) {
        return [];
    }

    // Minimum and maximum values

    const minDistance = Math.min(
        ...availableStations.map(s => s.distance)
    );

    const maxDistance = Math.max(
        ...availableStations.map(s => s.distance)
    );

    const minRate = Math.min(
        ...availableStations.map(s => s.rate)
    );

    const maxRate = Math.max(
        ...availableStations.map(s => s.rate)
    );

    const minWait = Math.min(
        ...availableStations.map(s => s.wait)
    );

    const maxWait = Math.max(
        ...availableStations.map(s => s.wait)
    );

    const maxSlots = Math.max(
        ...availableStations.map(s => s.slots)
    );

    // Normalization function

    function normalize(value, min, max) {

        if (max === min) {
            return 0.5;
        }

        return (value - min) / (max - min);
    }

    // Calculate WSM score

    const rankedStations = availableStations.map(station => {

        const distanceScore =
            1 - normalize(
                station.distance,
                minDistance,
                maxDistance
            );

        const priceScore =
            1 - normalize(
                station.rate,
                minRate,
                maxRate
            );

        const waitingScore =
            1 - normalize(
                station.wait,
                minWait,
                maxWait
            );

        const availabilityScore =
            station.slots / maxSlots;

        const score =
            (distanceScore * 0.30) +
            (waitingScore * 0.25) +
            (priceScore * 0.20) +
            (availabilityScore * 0.25);

        return {
            ...station,
            optimizationScore: (score * 100).toFixed(2)
        };
    });

    // Sort by highest score

    rankedStations.sort(
        (a, b) =>
            Number(b.optimizationScore) -
            Number(a.optimizationScore)
    );

    return rankedStations;
}


/* =====================================
   STEP 3: DISPLAY OPTIMIZATION RESULTS
===================================== */

function displayOptimizedStations() {

    const resultsDiv =
        document.getElementById("optimizationResults");

    if (!resultsDiv) {
        console.error("Optimization results section not found.");
        return;
    }

    const currentStations =
        getCurrentOptimizationStations();

    const rankedStations =
        optimizeChargingStations(currentStations);

    if (rankedStations.length === 0) {

        resultsDiv.innerHTML = `
            <h3>Optimized Charging Stations</h3>
            <p>No available charging stations found
            for the selected date.</p>
        `;

        return;
    }

    // Display results

    resultsDiv.innerHTML = `
        <h3>Optimized Charging Stations</h3>

        <p>
            Stations ranked using the Weighted Sum Model.
        </p>

        ${rankedStations.map((station, index) => {

            const rankLabel = index === 0
                ? "Best Recommended Station"
                : "Rank " + (index + 1);

            return `
                <div class="station-card">

                    <div class="station-top">

                        <strong>${rankLabel}</strong>

                        <span class="status available">
                            ${station.slots} slots available
                        </span>

                    </div>

                    <h3>${station.name}</h3>

                    <p>${station.area}</p>

                    <p>
                        Distance: ${station.distance} km<br>
                        Price: Rs. ${station.rate}/kWh<br>
                        Waiting time: ${station.wait} minutes<br>
                        Available slots: ${station.slots}
                    </p>

                    <p>
                        Optimization Score:
                        <strong>
                            ${station.optimizationScore}%
                        </strong>
                    </p>

                    <button
                        type="button"
                        class="btn primary optimize-book"
                        data-id="${station.id}">

                        Book This Station

                    </button>

                </div>
            `;

        }).join("")}
    `;

    // Connect booking buttons

    resultsDiv
        .querySelectorAll(".optimize-book")
        .forEach(button => {

            button.addEventListener("click", () => {

                const stationId =
                    Number(button.dataset.id);

                openBooking(stationId);

            });

        });

}


/* =====================================
   STEP 4: OPTIMIZATION BUTTON
===================================== */

function initializeOptimization() {

    const optimizeBtn =
        document.getElementById("optimizeBtn");

    if (optimizeBtn) {

        optimizeBtn.addEventListener(
            "click",
            displayOptimizedStations
        );

    }

}


/* =====================================
   STEP 5: REFRESH AFTER BOOKING
===================================== */

function refreshOptimization() {

    displayOptimizedStations();

}


// Initialize button

if (document.readyState === "loading") {

    document.addEventListener(
        "DOMContentLoaded",
        initializeOptimization
    );

} else {

    initializeOptimization();

}