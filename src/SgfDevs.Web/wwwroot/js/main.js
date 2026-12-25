$(function() {
    $('.something').on('click', function () {
        console.log("Horsin' Around");
    });
    
    $('.scroll_trigger').on('click', function () {
        let scrollTrigger = $(this);
        let screenWidth = $(window).width();
        let scrollContainer = $('.scroll', $(this).parent());
        let scrollContainerWidth = scrollContainer[0].scrollWidth;
        let scrollAmount = $(this).hasClass('scroll_right') ? 300 : -300;
        let scrollContainerLeftPosition = scrollContainer.scrollLeft();
        let firstScrollItem = $('.card:first-child');
        
        scrollContainer.css('scroll-snap-type', 'none');
        
        scrollContainer.stop().animate({scrollLeft: scrollContainerLeftPosition + scrollAmount}, 100, function () {
            scrollContainer.css('scroll-snap-type', 'x mandatory');

            let scrollItemLeftPosition = Math.abs(firstScrollItem.offset().left) + screenWidth;
            let endEdgeDiff = Math.abs(scrollItemLeftPosition - scrollContainerWidth) - 50;
            let startingEdgeDiff = Math.abs(scrollItemLeftPosition - screenWidth) - 50;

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
        let parent = $(this).closest('.checkbox_list');
        let checkboxName = parent.data('name');

        var checkedItems = $('input:checked', parent).map(function (i, e) {
            return $(e).val();
        }).get();

        $('.values', parent).val(checkedItems.join(','));
    });

    $('.sgf_toggle input').change(function () {
        let toggle = $(this);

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

    const menu = document.getElementById('site-nav');
    const toggle = document.querySelector('.mobile-nav__toggle');

    function closeMenu() {
        if (toggle.getAttribute('aria-expanded') === 'true') {
            toggle.setAttribute('aria-expanded', 'false');
        }
        menu.querySelectorAll('details[open]').forEach(dropdown => dropdown.open = false);
    }

    toggle.addEventListener('click', () => {
        if (toggle.getAttribute('aria-expanded') === 'true') {
            closeMenu();
        } else {
            toggle.setAttribute('aria-expanded', 'true');
        }
    });

    function dismissOutside(event) {
        if (!menu.contains(event.target) && !toggle.contains(event.target)) {
            closeMenu();
            return;
        }

        for (const dropdown of menu.querySelectorAll('details[open]')) {
            if (!dropdown.contains(event.target)) dropdown.open = false;
        }
    }

    document.addEventListener('focusin', dismissOutside);
    document.addEventListener('click', event => {
        if (menu.contains(event.target) && event.target.closest('a')) {
            closeMenu();
        } else {
            dismissOutside(event);
        }
    });

    document.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;

        const dropdown = menu.querySelector('details[open]');
        if (dropdown) {
            dropdown.open = false;
            dropdown.querySelector('summary').focus();
        } else if (toggle.getAttribute('aria-expanded') === 'true') {
            closeMenu();
            toggle.focus();
        }
    });
});