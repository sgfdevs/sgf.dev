$(function() {
    $('.something').on('click', function () {
        console.log("Horsin' Around");
    });
    
    $('.scroll_trigger').on('click', function () {
        var scrollTrigger = $(this);
        var screenWidth = $(window).width();
        var scrollContainer = $('.scroll', scrollTrigger.parent());
        var scrollContainerWidth = scrollContainer.prop('scrollWidth');
        var scrollAmount = scrollTrigger.hasClass('scroll_right') ? 300 : -300;
        var scrollContainerLeftPosition = scrollContainer.scrollLeft();
        var firstScrollItem = $('.card:first-child');
        
        scrollContainer.css('scroll-snap-type', 'none');
        
        scrollContainer.stop().animate({scrollLeft: scrollContainerLeftPosition + scrollAmount}, 100, function () {
            scrollContainer.css('scroll-snap-type', 'x mandatory');

            var scrollItemLeftPosition = Math.abs(firstScrollItem.offset().left) + screenWidth;
            var endEdgeDiff = Math.abs(scrollItemLeftPosition - scrollContainerWidth) - 50;
            var startingEdgeDiff = Math.abs(scrollItemLeftPosition - screenWidth) - 50;

            $('.scroll_trigger').removeClass('disabled');
            
            if(!endEdgeDiff) {
                console.log('at the end');
                scrollTrigger.addClass('disabled');
            }
            else if(!startingEdgeDiff) {
                console.log('at the beginning');
                scrollTrigger.addClass('disabled');
            }
        });
        
        return false;
    });

    $('.checkbox_list input').change(function () {
        var parent = $(this).closest('.checkbox_list');

        var checkedItems = $('input:checked', parent).map(function (i, e) {
            return $(e).val();
        }).get();

        $('.values', parent).val(checkedItems.join(','));
    });

    $('.sgf_toggle input').change(function () {
        var toggle = $(this);

        if (toggle.is(':checked')) {
            toggle.val('true');
        } else {
            toggle.val('false');
        }
    });

    $('#updates_subscribe').on('submit', function (e) {
        var emailAddress = $('#email').val();

        if (validateEmail(emailAddress)) {
            $.post($(this).attr('action'), $(this).serialize()).done(function (data) {
                $('#email').val('');
                swal('Check your email', "You'll be sent an email to confirm your subscriptions to our newsletter", 'success');
            });
        } else {
            swal('Whoops', 'Something went wrong... Please double check that your email address is valid. And if so, yell at us on the Twitter and tell us our stuff is broken.', 'error');
        }

        //e.preventDefault();
        return false;
    });

    $('.null_check_hint').on('click', function () {
        swal('The answer is SGF', "This is an attempt to crack down on spam submissions. Hopefully it works and you are not a robot sniffing out the answer to this riddle. Welp. See ya later.", 'success');
    });

    function validateEmail(email) {
        var re = /\S+@\S+\.\S+/;
        return re.test(email);
    };

    var menu = $('#site-nav');
    var menuToggle = $('.mobile-nav__toggle');
    var dropdowns = menu.find('.nav-dropdown > button');

    function closeMenu() {
        menuToggle.attr('aria-expanded', 'false');
        $('body').removeClass('mobile-nav-open');
        dropdowns.attr('aria-expanded', 'false');
    }

    menuToggle.on('click', function () {
        if (menuToggle.attr('aria-expanded') === 'true') {
            closeMenu();
        } else {
            menuToggle.attr('aria-expanded', 'true');
            $('body').addClass('mobile-nav-open');
        }
    });

    dropdowns.on('click', function () {
        var button = $(this);
        button.attr('aria-expanded', button.attr('aria-expanded') === 'true' ? 'false' : 'true');
    });

    menu.on('click', 'a', closeMenu);

    $(document).on('click focusin', function (event) {
        if (menuToggle.attr('aria-expanded') !== 'true' && !dropdowns.is('[aria-expanded="true"]')) return;

        var target = $(event.target);
        if (!target.closest('#site-nav, .mobile-nav__toggle').length) {
            closeMenu();
            return;
        }

        var current = target.closest('.nav-dropdown').children('button');
        dropdowns.not(current).attr('aria-expanded', 'false');
    });

    $(document).on('keydown', function (event) {
        if (event.which !== 27 && event.key !== 'Escape') return;

        var openDropdown = dropdowns.filter('[aria-expanded="true"]');
        if (openDropdown.length) {
            openDropdown.attr('aria-expanded', 'false').focus();
        } else if (menuToggle.attr('aria-expanded') === 'true') {
            closeMenu();
            menuToggle.focus();
        }
    });
});
